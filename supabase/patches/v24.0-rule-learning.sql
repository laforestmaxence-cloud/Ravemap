create or replace function public.ravemap_rule_preview(p_keyword text,p_category text,p_weight integer default 10)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare k text:=public.ravemap_normalize(p_keyword); result jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Acces administrateur refuse' using errcode='42501'; end if;
if k is null or length(k) not between 3 and 80 or p_weight is null or p_weight not between 1 and 30 or not exists(select 1 from public.categories where id=p_category) then raise exception 'Regle invalide'; end if;
if exists(select 1 from public.classification_rules where target_type='category' and target_id=p_category and public.ravemap_normalize(keyword)=k) then raise exception 'Regle deja existante'; end if;
with matched as materialized (
select e.*,case when strpos(' '||public.ravemap_normalize(e.title)||' ',' '||k||' ')>0 then p_weight*2 else p_weight end as extra
from public.events e where strpos(' '||public.ravemap_normalize(e.title)||' ',' '||k||' ')>0 or strpos(' '||public.ravemap_normalize(split_part(coalesce(e.description,''),chr(10)||'Source :',1))||' ',' '||k||' ')>0
), scores as (
select m.id,m.title,m.category_id,m.classification_locked,m.classification_review_required,m.classification_details,
public.ravemap_classify_text(m.title,m.description) old_result,
(select jsonb_object_agg(id,score) from (select id,max(score) score from (
select target_id id,score from public.ravemap_rule_scores(m.title,m.description) where target_type='category' and target_id<>p_category
union all select p_category, m.extra+coalesce((select score from public.ravemap_rule_scores(m.title,m.description) where target_type='category' and target_id=p_category),0)
union all select s.category_id,r.score from public.ravemap_rule_scores(m.title,m.description) r join public.subcategories s on s.id=r.target_id and s.enabled where r.target_type='subcategory'
) a group by id) b) new_scores
from matched m
), ranked as (
select s.*,(select key from jsonb_each_text(new_scores) order by value::int desc,key limit 1) winner,
(select value::int from jsonb_each_text(new_scores) order by value::int desc,key limit 1) best,
coalesce((select value::int from jsonb_each_text(new_scores) order by value::int desc,key offset 1 limit 1),0) runner from scores s
), final as (select *,case when best>=10 and (runner=0 or best-runner>=5) then winner end proposed from ranked)
select jsonb_build_object('keyword',k,'category',p_category,'weight',p_weight,'matched',count(*),'locked',count(*) filter(where classification_locked),'resolved',count(*) filter(where not classification_locked and classification_review_required and proposed is not null),'new_uncertain',count(*) filter(where not classification_locked and not classification_review_required and proposed is null),'changed',count(*) filter(where not classification_locked and proposed is not null and proposed<>category_id),'manual_conflicts',count(*) filter(where classification_details->>'manual_review'='true' and proposed is distinct from category_id),'examples',coalesce((select jsonb_agg(to_jsonb(x)) from (select title,category_id,proposed,classification_locked from final order by classification_review_required desc,title limit 15)x),'[]'::jsonb)) into result from final;
return result;
end $$;
create or replace function public.ravemap_rule_suggestions()
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Acces administrateur refuse' using errcode='42501'; end if;
with tokens as (select distinct e.id,e.category_id,t.word from public.events e cross join lateral regexp_split_to_table(public.ravemap_normalize(e.title),' ') t(word) where e.classification_details->>'manual_review'='true' and length(t.word)>=5 and t.word !~ '[0-9]' and t.word not in ('spectacle','gratuit','samedi','dimanche','vendredi','mercredi','jeudi','mardi','lundi','decembre','novembre','janvier','fevrier','octobre','septembre','juillet','avec','pour','dans','autour','centre','toulouse')), candidates as (select word,category_id,count(*) support from tokens group by 1,2 having count(*)>=2), eligible as (select c.*, (select count(*) from public.events e where e.classification_details->>'manual_review'='true' and e.category_id<>c.category_id and strpos(' '||public.ravemap_normalize(e.title)||' ',' '||c.word||' ')>0) conflicts from candidates c where not exists(select 1 from public.classification_rules r where r.target_type='category' and r.target_id=c.category_id and public.ravemap_normalize(r.keyword)=c.word))
select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from (select * from eligible where conflicts=0 order by support desc,word limit 40)x;
return result;
end $$;
create or replace function public.ravemap_approve_rule(p_keyword text,p_category text,p_weight integer,p_preview jsonb)
returns bigint language plpgsql security invoker set search_path='' as $$
declare actual jsonb; rid bigint;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Acces administrateur refuse' using errcode='42501'; end if;
perform pg_advisory_xact_lock(240024::bigint);
actual:=public.ravemap_rule_preview(p_keyword,p_category,p_weight);
if actual is distinct from p_preview then raise exception 'Simulation modifiee : recommencer'; end if;
if (actual->>'manual_conflicts')::int>0 then raise exception 'Conflit avec validation manuelle'; end if;
insert into public.classification_rules(target_type,target_id,keyword,weight,enabled) values('category',p_category,public.ravemap_normalize(p_keyword),p_weight,true) returning id into rid;
return rid;
end $$;
revoke execute on function public.ravemap_rule_preview(text,text,integer),public.ravemap_rule_suggestions(),public.ravemap_approve_rule(text,text,integer,jsonb) from public,anon;
grant execute on function public.ravemap_rule_preview(text,text,integer),public.ravemap_rule_suggestions(),public.ravemap_approve_rule(text,text,integer,jsonb) to authenticated;
