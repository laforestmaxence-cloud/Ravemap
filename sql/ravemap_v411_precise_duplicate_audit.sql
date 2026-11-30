create view ravemap_quality_private.catalog_duplicate_precise_v411 with(security_invoker=true) as
select d.normalized_title,d.city,d.start_at,e.end_at,round(v.latitude::numeric,5) latitude,round(v.longitude::numeric,5) longitude,count(*) occurrences,array_agg(e.id order by e.id) event_ids
from ravemap_quality_private.catalog_duplicate_candidates_v410 d join public.events e on e.id=any(d.event_ids) join public.venues v on v.id=e.venue_id
where e.start_at=d.start_at and v.latitude is not null and v.longitude is not null
group by 1,2,3,4,5,6 having count(*)>1;
revoke all on ravemap_quality_private.catalog_duplicate_precise_v411 from public,anon,authenticated;