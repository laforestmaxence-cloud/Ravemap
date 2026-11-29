create or replace function public.ravemap_v241_suggestions() returns jsonb language plpgsql security invoker set search_path='' as $$
declare v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with labels as (
select id event_id,'category'::text typ,category_id target from public.events where classification_details->>'manual_review'='true'
union all select event_id,'genre',genre_id from public.event_genres where assignment_method='manual'
union all select event_id,'subcategory',subcategory_id from public.event_subcategories where assignment_method='manual'
union all select event_id,'interest',interest_id from public.event_interests where assignment_method='manual'
), tokens as (select distinct l.*,w.word from labels l join public.events e on e.id=l.event_id cross join lateral regexp_split_to_table(public.ravemap_normalize(e.title),' ') w(word) where length(w.word)>=5 and w.word !~ '[0-9]' and w.word not in ('samedi','dimanche','vendredi','mercredi','jeudi','mardi','lundi','toulouse','centre','decembre','novembre','janvier','fevrier','octobre','septembre','juillet','autour','gratuit')),
c as (select typ,target,word,count(*) support from tokens group by 1,2,3 having count(*)>=2)
select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into v from (select * from c where not exists(select 1 from public.classification_rules r where r.target_type=c.typ and r.target_id=c.target and public.ravemap_normalize(r.keyword)=c.word) and not exists(select 1 from tokens t where t.word=c.word and t.typ=c.typ and t.target<>c.target and c.typ='category') order by support desc,typ,target,word limit 60)x;
return v;end $$;
revoke execute on function public.ravemap_v241_suggestions() from public,anon;
grant execute on function public.ravemap_v241_suggestions() to authenticated;