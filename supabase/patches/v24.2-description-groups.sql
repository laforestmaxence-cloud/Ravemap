create or replace function public.ravemap_v242_groups(p_limit integer default 30)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with docs as materialized (
select e.id,e.title,e.category_id,e.updated_at,public.ravemap_normalize(split_part(coalesce(e.description,''),chr(10)||'Source :',1)) d,public.ravemap_normalize(e.title) t
from public.events e where e.classification_review_required and not public.ravemap_v241_protected(e.id)
), words as (
select d.id,w.word,w.pos,lead(w.word) over(partition by d.id,w.part order by w.pos) next_word
from docs d cross join lateral (
select word,pos,1 part from regexp_split_to_table(left(d.d,6000),' ') with ordinality s(word,pos)
union all select word,pos,2 from regexp_split_to_table(left(d.t,1000),' ') with ordinality s(word,pos)
) w
), clean as (
select *,word ~ '^[a-z]{4,}$' and word not in ('avec','pour','dans','cette','vous','nous','leur','leurs','notre','votre','plus','tous','tout','toute','toutes','sont','sera','entre','ainsi','aussi','comme','venir','propose','proposons','rendez','autour','centre','toulouse','metropole','samedi','dimanche','lundi','mardi','mercredi','jeudi','vendredi','janvier','fevrier','mars','avril','juin','juillet','aout','septembre','octobre','novembre','decembre','annee','heures','minutes','gratuit','entree','information','informations','reservation','public','source','openagenda','licence','editeur','recuperation','originale') good
from words
), tokens as (
select distinct id,word phrase from clean where good
union select distinct id,word||' '||next_word from clean where good and next_word ~ '^[a-z]{4,}$' and next_word not in ('avec','pour','dans','cette','vous','nous','leur','leurs','notre','votre','plus','tous','tout','toute','toutes','sont','sera','entre','ainsi','aussi','comme','venir','propose','rendez','centre','toulouse','metropole','samedi','dimanche','lundi','mardi','mercredi','jeudi','vendredi','janvier','fevrier','mars','avril','juin','juillet','aout','septembre','octobre','novembre','decembre','annee','heures','minutes','gratuit','entree','information','informations','reservation','public','source','openagenda','licence','editeur','recuperation','originale')
), groups as (
select phrase,count(*) support from tokens group by phrase having count(*)>=2 order by count(*) desc,length(phrase) desc,phrase limit greatest(1,least(coalesce(p_limit,30),60))
), output as (
select g.phrase,g.support,
(select jsonb_agg(to_jsonb(x) order by x.n desc,x.category_id) from (select d.category_id,count(*) n from tokens t join docs d on d.id=t.id where t.phrase=g.phrase group by d.category_id)x) category_distribution,
(select jsonb_agg(to_jsonb(x) order by x.title,x.id) from (select d.id,d.title,d.category_id,d.updated_at,left(d.d,220) excerpt from tokens t join docs d on d.id=t.id where t.phrase=g.phrase order by d.title,d.id limit 25)x) events
from groups g)
select coalesce(jsonb_agg(to_jsonb(o) order by o.support desc,length(o.phrase) desc,o.phrase),'[]'::jsonb) into result from output o;
return result;
end $$;
create or replace function public.ravemap_v242_batch_category(p_items jsonb,p_category text)
returns integer language plpgsql security invoker set search_path='' as $$
declare item jsonb;e public.events%rowtype;n integer:=0;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
if jsonb_typeof(p_items) is distinct from 'array' or not exists(select 1 from public.categories where id=p_category) then raise exception 'Lot invalide';end if;
if jsonb_array_length(p_items) not between 1 and 25 then raise exception 'Lot de 1 a 25';end if;
for item in select value from jsonb_array_elements(p_items) order by value->>'id' loop
select * into e from public.events where id=(item->>'id')::uuid for update;
if not found or e.updated_at is distinct from (item->>'updated_at')::timestamptz or not e.classification_review_required or public.ravemap_v241_protected(e.id) then raise exception 'Evenement modifie ou protege';end if;
if exists(select 1 from public.event_subcategories es join public.subcategories s on s.id=es.subcategory_id where es.event_id=e.id and s.category_id<>p_category) then raise exception 'Sous-categories incompatibles : validation individuelle requise';end if;
update public.events set category_id=p_category,classification_original_category=coalesce(classification_original_category,e.category_id),classification_locked=true,classification_review_required=false,classification_version=greatest(classification_version,23),classified_at=clock_timestamp(),classification_details=classification_details||jsonb_build_object('manual_review',true,'reviewed_at',clock_timestamp(),'review_method','v242_group') where id=e.id;
n:=n+1;
end loop;
return n;
end $$;
revoke execute on function public.ravemap_v242_groups(integer),public.ravemap_v242_batch_category(jsonb,text) from public,anon;
grant execute on function public.ravemap_v242_groups(integer),public.ravemap_v242_batch_category(jsonb,text) to authenticated;