CREATE OR REPLACE FUNCTION public.ravemap_v244_scores(p_title text, p_description text,p_rule bigint,p_weight integer)
 RETURNS TABLE(target_type text, target_id text, score integer)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ with i as (select ' '||public.ravemap_normalize(p_title)||' ' t,' '||public.ravemap_normalize(split_part(coalesce(p_description,''),chr(10)||'Source :',1))||' ' d), r as (select c.target_type,c.target_id,public.ravemap_normalize(c.keyword) k,max(case when c.id=p_rule then p_weight else c.weight end) w from public.classification_rules c where c.enabled and (case when c.id=p_rule then p_weight else c.weight end)>0 group by 1,2,3), m as (select r.*,case when strpos(i.t,' '||r.k||' ')>0 then r.w*2 when strpos(i.d,' '||r.k||' ')>0 then r.w else 0 end s from r cross join i where r.k<>'') select m.target_type,m.target_id,sum(m.s)::integer from m where m.s>0 group by 1,2 $function$
;
CREATE OR REPLACE FUNCTION public.ravemap_v244_classify(p_title text,p_description text,p_rule bigint,p_weight integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with v as (select * from public.ravemap_v244_scores(p_title,p_description,p_rule,p_weight) r where
case r.target_type when 'category' then exists(select 1 from public.categories c where c.id=r.target_id) when 'genre' then exists(select 1 from public.genres g where g.id=r.target_id) when 'subcategory' then exists(select 1 from public.subcategories s where s.id=r.target_id and s.enabled) when 'interest' then exists(select 1 from public.interests i where i.id=r.target_id and i.enabled) else false end),
e as (select target_id id,score from v where target_type='category' union all select s.category_id,v.score from v join public.subcategories s on s.id=v.target_id where v.target_type='subcategory'),
c as (select id,max(score) score from e group by id union all select 'music',max(score) from v where target_type='genre' and not exists(select 1 from e) having count(*)>0),
b as (select (array_agg(id order by score desc,id))[1] id,coalesce(max(score),0) s,coalesce((array_agg(score order by score desc,id))[2],0) runner from c)
select jsonb_build_object('category',case when s>=10 and (runner=0 or s-runner>=5) then id end,'review_required',s<10 or (runner>0 and s-runner<5),'reason',case when s<10 then 'insufficient_evidence' when runner>0 and s-runner<5 then 'ambiguous_category' else 'classified' end,'category_scores',coalesce((select jsonb_object_agg(id,score) from c),'{}'::jsonb),'genres',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='genre'),'{}'::jsonb),'subcategories',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='subcategory'),'{}'::jsonb),'interests',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='interest'),'{}'::jsonb)) from b $function$
;
create or replace function public.ravemap_v244_audit() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with docs as materialized (select id,category_id,classification_review_required,classification_details, ' '||public.ravemap_normalize(title)||' ' t,' '||public.ravemap_normalize(split_part(coalesce(description,''),chr(10)||'Source :',1))||' ' d from public.events),
rules as materialized (select r.*,public.ravemap_normalize(keyword) k,case when target_type='category' then target_id when target_type='subcategory' then (select category_id from public.subcategories where id=r.target_id and enabled) end cat from public.classification_rules r),
stats as (select r.id,r.target_type,r.target_id,r.keyword,r.weight,r.enabled,count(d.id) matches,count(d.id) filter(where strpos(d.t,' '||r.k||' ')>0) title_matches,count(d.id) filter(where d.classification_review_required) uncertain,count(d.id) filter(where r.cat=d.category_id) category_agreement,count(d.id) filter(where d.classification_details->>'manual_review'='true' and r.cat is not null and r.cat<>d.category_id) manual_disagreements,(select count(*) from rules z where z.id<>r.id and z.enabled and z.k=r.k and z.target_type=r.target_type and z.target_id=r.target_id) redundant,(select count(*) from rules z where z.id<>r.id and z.enabled and z.k=r.k and z.cat is not null and r.cat is not null and z.cat<>r.cat) conflicts from rules r left join docs d on r.k<>'' and (strpos(d.t,' '||r.k||' ')>0 or strpos(d.d,' '||r.k||' ')>0) group by r.id,r.target_type,r.target_id,r.keyword,r.weight,r.enabled,r.k,r.cat),
ranked as (select *,case when not enabled then 'disabled' when redundant>0 then 'redundant' when conflicts>0 or manual_disagreements>0 then 'conflict' when matches=0 then 'unobserved' when uncertain*2>=matches then 'review' else 'observed' end status,case when enabled and (conflicts>0 or manual_disagreements>0) then greatest(1,weight-5) when enabled and redundant>0 then 0 else null end suggested_weight from stats)
select coalesce(jsonb_agg(to_jsonb(x) order by x.conflicts desc,x.manual_disagreements desc,x.redundant desc,x.uncertain desc,x.id),'[]'::jsonb) into v from ranked x;
return v;end $$;
create or replace function public.ravemap_v244_preview(p_rule bigint,p_weight integer) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare r public.classification_rules%rowtype;v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select * into r from public.classification_rules where id=p_rule and enabled;
if not found or p_weight is null or p_weight not between 0 and 100 then raise exception 'Regle ou poids invalide';end if;
with m as materialized (select id,title,public.ravemap_v241_protected(id) protected,public.ravemap_classify_text(title,description) before,public.ravemap_v244_classify(title,description,p_rule,p_weight) after from public.events where public.ravemap_v241_matches(title,description,r.keyword)),
delta as (select *,before is distinct from after changed from m)
select jsonb_build_object('rule_id',p_rule,'old_weight',r.weight,'new_weight',p_weight,'matched',count(*),'protected',count(*) filter(where protected),'changed',count(*) filter(where changed and not protected),'protected_changes',count(*) filter(where changed and protected),'resolved',count(*) filter(where not protected and (before->>'review_required')::boolean and not (after->>'review_required')::boolean),'new_uncertain',count(*) filter(where not protected and not (before->>'review_required')::boolean and (after->>'review_required')::boolean),'category_changes',count(*) filter(where not protected and before->>'category' is distinct from after->>'category'),'examples',coalesce((select jsonb_agg(to_jsonb(x)) from (select title,protected,before,after from delta where changed order by protected desc,id limit 15)x),'[]'::jsonb)) into v from delta;
return v;end $$;
revoke execute on function public.ravemap_v244_scores(text,text,bigint,integer),public.ravemap_v244_classify(text,text,bigint,integer),public.ravemap_v244_audit(),public.ravemap_v244_preview(bigint,integer) from public,anon;
grant execute on function public.ravemap_v244_scores(text,text,bigint,integer),public.ravemap_v244_classify(text,text,bigint,integer),public.ravemap_v244_audit(),public.ravemap_v244_preview(bigint,integer) to authenticated;