create view ravemap_quality_private.catalog_department_v410 with(security_invoker=true) as
select t.code,t.name,count(e.id) active_occurrences,count(distinct coalesce(e.attribute_provenance#>>'{transverse_v402,uid}',e.id::text)) distinct_series,count(e.id) filter(where e.price_min=0 and e.price_max=0) explicitly_free,count(e.id) filter(where e.classification_review_required) classification_review
from public.ravemap_v272_territories t left join public.ravemap_v272_geo g on g.department_code=t.code left join public.events e on e.venue_id=g.venue_id and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now()
where t.kind='department' group by t.code,t.name;
revoke all on ravemap_quality_private.catalog_department_v410 from public,anon,authenticated;
create view ravemap_quality_private.catalog_duplicate_candidates_v410 with(security_invoker=true) as
select lower(trim(e.title)) normalized_title,lower(trim(v.city)) city,e.start_at,count(*) occurrences,array_agg(e.id order by e.id) event_ids
from public.events e join public.venues v on v.id=e.venue_id where e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now() group by 1,2,3 having count(*)>1;
revoke all on ravemap_quality_private.catalog_duplicate_candidates_v410 from public,anon,authenticated;
create or replace function ravemap_quality_private.classify_transverse_v410() returns integer language plpgsql security invoker set search_path='' as $$
declare n int;begin
with c as (select e.id,r.uid,r.source_updated,case
when lower(e.title) ~ '(m[ée]tamorphoses photographiques|histoire de l.appareil photographique)' or lower(coalesce(e.description,'')) ~ '(notre exposition|l.exposition.{0,70}(retrace|monographique|importance|artiste)|ensemble d.expositions)' then 'art'
when lower(e.title) ~ 'café bricol' or r.payload#>'{keywords,fr}' @> '["atelier"]'::jsonb then 'workshop'
when lower(coalesce(e.description,'')) ~ 'café discussion pour apprendre' or lower(e.title) ~ 'concours d.[ée]criture' then 'culture'
when r.payload#>'{keywords,fr}' @> '["nature","balade"]'::jsonb then 'nature'
when lower(coalesce(e.description,'')) ~ 'visite de la chapelle' then 'heritage'
else null end target from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' where e.publication_status='published' and e.visibility='public' and e.category_id='other' and e.classification_review_required and not e.classification_locked and e.classification_details->>'manual_review' is distinct from 'true' and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload#>>'{title,fr}'=e.title and not exists(select 1 from public.event_genres g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_subcategories g where g.event_id=e.id and g.assignment_method='manual') and not exists(select 1 from public.event_interests g where g.event_id=e.id and g.assignment_method='manual'))
update public.events e set category_id=c.target,classification_review_required=false,classification_version=greatest(e.classification_version,410),classified_at=now(),classification_details=e.classification_details||jsonb_build_object('category',c.target,'review_required',false,'refinement','transverse_v410'),attribute_provenance=e.attribute_provenance||jsonb_build_object('classification_v410',jsonb_build_object('source_uid',c.uid,'source_updated_at',c.source_updated,'category',c.target,'method','explicit_source_evidence')) from c where e.id=c.id and c.target is not null and not e.classification_locked;
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.classify_transverse_v410() from public,anon,authenticated;
select cron.schedule('ravemap-v410-classification','1-59/10 * * * *','select ravemap_quality_private.classify_transverse_v410()');