CREATE OR REPLACE FUNCTION public.ravemap_v241_scores(p_title text, p_description text, p_type text, p_target text, p_keyword text, p_weight integer)
 RETURNS TABLE(target_type text, target_id text, score integer)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ with i as (select ' '||public.ravemap_normalize(p_title)||' ' t,' '||public.ravemap_normalize(split_part(coalesce(p_description,''),chr(10)||'Source :',1))||' ' d), r as (select c.target_type,c.target_id,public.ravemap_normalize(c.keyword) k,max(c.weight) w from (select target_type,target_id,keyword,weight from public.classification_rules where enabled union all select p_type,p_target,p_keyword,p_weight where p_type is not null) c where c.weight>0 group by 1,2,3), m as (select r.*,case when strpos(i.t,' '||r.k||' ')>0 then r.w*2 when strpos(i.d,' '||r.k||' ')>0 then r.w else 0 end s from r cross join i where r.k<>'') select m.target_type,m.target_id,sum(m.s)::integer from m where m.s>0 group by 1,2 $function$
;
CREATE OR REPLACE FUNCTION public.ravemap_v241_classify(p_title text, p_description text, p_type text, p_target text, p_keyword text, p_weight integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with v as (select * from public.ravemap_v241_scores(p_title,p_description,p_type,p_target,p_keyword,p_weight) r where
case r.target_type when 'category' then exists(select 1 from public.categories c where c.id=r.target_id) when 'genre' then exists(select 1 from public.genres g where g.id=r.target_id) when 'subcategory' then exists(select 1 from public.subcategories s where s.id=r.target_id and s.enabled) when 'interest' then exists(select 1 from public.interests i where i.id=r.target_id and i.enabled) else false end),
e as (select target_id id,score from v where target_type='category' union all select s.category_id,v.score from v join public.subcategories s on s.id=v.target_id where v.target_type='subcategory'),
c as (select id,max(score) score from e group by id union all select 'music',max(score) from v where target_type='genre' and not exists(select 1 from e) having count(*)>0),
b as (select (array_agg(id order by score desc,id))[1] id,coalesce(max(score),0) s,coalesce((array_agg(score order by score desc,id))[2],0) runner from c)
select jsonb_build_object('category',case when s>=10 and (runner=0 or s-runner>=5) then id end,'review_required',s<10 or (runner>0 and s-runner<5),'reason',case when s<10 then 'insufficient_evidence' when runner>0 and s-runner<5 then 'ambiguous_category' else 'classified' end,'category_scores',coalesce((select jsonb_object_agg(id,score) from c),'{}'::jsonb),'genres',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='genre'),'{}'::jsonb),'subcategories',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='subcategory'),'{}'::jsonb),'interests',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='interest'),'{}'::jsonb)) from b $function$
;
create table public.rule_change_history(id bigint generated always as identity primary key,rule_id bigint not null references public.classification_rules(id), action text not null check(action in ('activate','disable')), actor uuid, created_at timestamptz not null default now(), affected integer not null default 0);
alter table public.rule_change_history enable row level security;
create policy admin_rule_history on public.rule_change_history for all to authenticated using (public.is_ravemap_admin()) with check(public.is_ravemap_admin());
grant select,insert on public.rule_change_history to authenticated;
create or replace function public.ravemap_v241_protected(p_id uuid) returns boolean language sql stable security invoker set search_path='' as $$ select exists(select 1 from public.events where id=p_id and (classification_locked or classification_details->>'manual_review'='true')) or exists(select 1 from public.event_genres where event_id=p_id and assignment_method='manual') or exists(select 1 from public.event_subcategories where event_id=p_id and assignment_method='manual') or exists(select 1 from public.event_interests where event_id=p_id and assignment_method='manual') $$;
create or replace function public.ravemap_v241_matches(t text,d text,k text) returns boolean language sql stable set search_path='' as $$ select strpos(' '||public.ravemap_normalize(t)||' ',' '||public.ravemap_normalize(k)||' ')>0 or strpos(' '||public.ravemap_normalize(split_part(coalesce(d,''),chr(10)||'Source :',1))||' ',' '||public.ravemap_normalize(k)||' ')>0 $$;
create or replace function public.ravemap_v241_preview(p_type text,p_target text,p_keyword text,p_weight integer) returns jsonb language plpgsql security invoker set search_path='' as $$
declare k text:=public.ravemap_normalize(p_keyword); v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501'; end if;
if length(k) not between 3 and 80 or p_weight is null or p_weight not between 1 and 30 or not coalesce(case p_type when 'category' then exists(select 1 from public.categories where id=p_target) when 'genre' then exists(select 1 from public.genres where id=p_target) when 'subcategory' then exists(select 1 from public.subcategories where id=p_target and enabled) when 'interest' then exists(select 1 from public.interests where id=p_target and enabled) else false end,false) then raise exception 'Regle invalide'; end if;
if exists(select 1 from public.classification_rules where target_type=p_type and target_id=p_target and public.ravemap_normalize(keyword)=k) then raise exception 'Regle existante'; end if;
with m as materialized (select id,title,updated_at,public.ravemap_v241_protected(id) protected,public.ravemap_classify_text(title,description) before,public.ravemap_v241_classify(title,description,p_type,p_target,k,p_weight) after from public.events where public.ravemap_v241_matches(title,description,k))
select jsonb_build_object('matched',count(*),'protected',count(*) filter(where protected),'changed',count(*) filter(where not protected and before is distinct from after),'fingerprint',md5(coalesce(string_agg(id::text||updated_at::text||protected::text||before::text||after::text,'' order by id),'')),'examples',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,title,protected,before,after from m order by id limit 12)x),'[]'::jsonb)) into v from m;
return v;
end $$;
create or replace function public.ravemap_v241_apply(p_type text,p_target text,p_keyword text,p_weight integer,p_preview jsonb) returns bigint language plpgsql security invoker set search_path='' as $$
declare rid bigint;e record;n int:=0;v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
perform pg_advisory_xact_lock(240024::bigint);
v:=public.ravemap_v241_preview(p_type,p_target,p_keyword,p_weight);
if v is distinct from p_preview then raise exception 'Simulation obsolete';end if;
if (v->>'matched')::int>100 then raise exception 'Plus de 100 correspondances : choisir une expression precise';end if;
insert into public.classification_rules(target_type,target_id,keyword,weight,enabled) values(p_type,p_target,public.ravemap_normalize(p_keyword),p_weight,true) returning id into rid;
for e in select id from public.events where public.ravemap_v241_matches(title,description,p_keyword) order by id for update loop
if not public.ravemap_v241_protected(e.id) then perform public.ravemap_classify_event(e.id);n:=n+1;end if;
end loop;
insert into public.rule_change_history(rule_id,action,actor,affected) values(rid,'activate',auth.uid(),n);return rid;
end $$;
create or replace function public.ravemap_v241_disable(p_rule bigint) returns integer language plpgsql security invoker set search_path='' as $$
declare k text;e record;n int:=0;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
perform pg_advisory_xact_lock(240024::bigint);
select keyword into k from public.classification_rules where id=p_rule and enabled and exists(select 1 from public.rule_change_history where rule_id=p_rule and action='activate') for update;
if not found then raise exception 'Regle non eligible';end if;
if (select count(*) from public.events where public.ravemap_v241_matches(title,description,k))>100 then raise exception 'Plus de 100 correspondances';end if;
update public.classification_rules set enabled=false where id=p_rule;
for e in select id from public.events where public.ravemap_v241_matches(title,description,k) order by id for update loop
if not public.ravemap_v241_protected(e.id) then perform public.ravemap_classify_event(e.id);n:=n+1;end if;
end loop;
insert into public.rule_change_history(rule_id,action,actor,affected) values(p_rule,'disable',auth.uid(),n);return n;
end $$;
revoke execute on function public.ravemap_v241_preview(text,text,text,integer),public.ravemap_v241_apply(text,text,text,integer,jsonb),public.ravemap_v241_disable(bigint),public.ravemap_v241_protected(uuid),public.ravemap_v241_scores(text,text,text,text,text,integer),public.ravemap_v241_classify(text,text,text,text,text,integer) from public,anon;
grant execute on function public.ravemap_v241_preview(text,text,text,integer),public.ravemap_v241_apply(text,text,text,integer,jsonb),public.ravemap_v241_disable(bigint),public.ravemap_v241_protected(uuid),public.ravemap_v241_scores(text,text,text,text,text,integer),public.ravemap_v241_classify(text,text,text,text,text,integer) to authenticated;