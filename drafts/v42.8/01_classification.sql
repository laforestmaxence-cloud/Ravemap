-- DRAFT ONLY: no automatic deployment. Review before execution.
create or replace function ravemap_quality_private.classify_first_v428(p_event uuid) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
with candidates as (
select e.id,e.category_id,lower(coalesce(e.title,'')) title,lower(coalesce(e.description,'')) descr,lower(coalesce(r.payload#>>'{keywords,fr}','')) kw,r.uid,r.source_updated,r.observed_at
from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}'
where e.id=p_event and e.publication_status='published' and e.visibility='public' and e.category_id='other' and e.classification_review_required and not e.classification_locked and e.classification_details->>'manual_review' is distinct from 'true' and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload#>>'{title,fr}'=e.title and not exists(select 1 from public.event_genres g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_subcategories g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_interests g where g.event_id=e.id and g.assignment_method='manual')
), scored as (
select c.*,case
when title ~ 'march[ée]s? (des |de |aux )?(producteurs|pays|no[ëe]l|artisan)' or kw ~ '"march[ée]s?( agricole| de producteurs| des producteurs de pays)?"' then 'market'
when title ~ '(^|[^[:alpha:]])atelier([^[:alpha:]]|$)' then 'workshop'
when title ~ 'b[ée]b[ée] bouquine' or descr ~ 'pour les enfants de moins de 3 ans' then 'family'
when title ~ 'b[ée]n[ée]vole' or kw ~ '"devenir b[ée]n[ée]vole"' then 'associative'
when descr ~ 'sortie nature' then 'nature'
when kw ~ '"(humour|one man show|com[ée]die)"' or descr ~ '(one-woman-show|stand-up|com[ée]die [àa] sketch)' then 'culture'
when title ~ '(^|[^[:alpha:]])(expo|exposition)([^[:alpha:]]|$)' or kw ~ '"(art moderne|art contemporain|exposition)"' or descr ~ '(salon international d.art contemporain|exposition [àa] l.artiste|exposition monographique)' then 'art'
when title ~ 'jeu de piste' and descr ~ 'chapelle' then 'heritage'
else null end as target from candidates c
), chosen as (select * from scored where target is not null order by id limit 1000)
update public.events e set category_id=c.target,classification_review_required=false,classification_version=greatest(e.classification_version,405),classified_at=now(),classification_details=e.classification_details||jsonb_build_object('category',c.target,'review_required',false,'refinement','transverse_v405'),attribute_provenance=e.attribute_provenance||jsonb_build_object('classification_v405',jsonb_build_object('method','explicit_title_description_or_source_keywords','source_uid',c.uid,'source_updated_at',c.source_updated,'observed_at',c.observed_at,'previous_category',c.category_id,'category',c.target))
from chosen c where e.id=c.id and not e.classification_locked;
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.classify_first_v428(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.classify_second_v428(p_event uuid) returns integer language plpgsql security invoker set search_path='' as $$
declare n int;begin
with c as (select e.id,r.uid,r.source_updated,case
when lower(e.title) ~ '(m[ée]tamorphoses photographiques|histoire de l.appareil photographique)' or lower(coalesce(e.description,'')) ~ '(notre exposition|l.exposition.{0,70}(retrace|monographique|importance|artiste)|ensemble d.expositions)' then 'art'
when lower(e.title) ~ 'café bricol' or r.payload#>'{keywords,fr}' @> '["atelier"]'::jsonb then 'workshop'
when lower(coalesce(e.description,'')) ~ 'café discussion pour apprendre' or lower(e.title) ~ 'concours d.[ée]criture' then 'culture'
when r.payload#>'{keywords,fr}' @> '["nature","balade"]'::jsonb then 'nature'
when lower(coalesce(e.description,'')) ~ 'visite de la chapelle' then 'heritage'
else null end target from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' where e.id=p_event and e.publication_status='published' and e.visibility='public' and e.category_id='other' and e.classification_review_required and not e.classification_locked and e.classification_details->>'manual_review' is distinct from 'true' and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload#>>'{title,fr}'=e.title and not exists(select 1 from public.event_genres g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_subcategories g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_interests g where g.event_id=e.id and g.assignment_method='manual'))
update public.events e set category_id=c.target,classification_review_required=false,classification_version=greatest(e.classification_version,410),classified_at=now(),classification_details=e.classification_details||jsonb_build_object('category',c.target,'review_required',false,'refinement','transverse_v410'),attribute_provenance=e.attribute_provenance||jsonb_build_object('classification_v410',jsonb_build_object('source_uid',c.uid,'source_updated_at',c.source_updated,'category',c.target,'method','explicit_source_evidence')) from c where e.id=c.id and c.target is not null and not e.classification_locked;
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.classify_second_v428(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.classify_one_v428(p_event uuid) returns integer language plpgsql security invoker set search_path='' as $$
declare n int;begin
n:=ravemap_quality_private.classify_first_v428(p_event);
if n=0 then n:=ravemap_quality_private.classify_second_v428(p_event);end if;
return n;end $$;
revoke all on function ravemap_quality_private.classify_one_v428(uuid) from public,anon,authenticated;
