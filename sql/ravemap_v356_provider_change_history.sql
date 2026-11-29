create view ravemap_quality_private.provider_changes_v356 with (security_invoker=true) as
select 'openagenda'::text as provider, r.agenda_uid::text as collection_id, r.event_uid as external_id, r.id as observation_id, c.previous_id, c.detected_at, r.observed_at, c.changed_fields, 'etalab-2.0'::text as license
from ravemap_quality_private.openagenda_changes_v352 c join ravemap_quality_private.openagenda_raw_v351 r on r.id=c.observation_id
union all
select 'datatourisme'::text, 'datatourisme-public'::text, r.poi_uri, r.id, c.previous_id, c.detected_at, r.observed_at, c.changed_fields, r.license
from ravemap_quality_private.datatourisme_changes_v355 c join ravemap_quality_private.datatourisme_raw_v354 r on r.id=c.observation_id;
revoke all on ravemap_quality_private.provider_changes_v356 from public,anon,authenticated;
grant select on ravemap_quality_private.provider_changes_v356 to service_role;
create view ravemap_quality_private.provider_observation_health_v356 with (security_invoker=true) as
select 'openagenda'::text as provider, count(*) as observations, count(distinct (agenda_uid,event_uid)) as distinct_records, max(observed_at) as latest_observation, (select count(*) from ravemap_quality_private.openagenda_changes_v352) as changes from ravemap_quality_private.openagenda_raw_v351
union all
select 'datatourisme'::text, count(*), count(distinct poi_uri), max(observed_at), (select count(*) from ravemap_quality_private.datatourisme_changes_v355) from ravemap_quality_private.datatourisme_raw_v354;
revoke all on ravemap_quality_private.provider_observation_health_v356 from public,anon,authenticated;
grant select on ravemap_quality_private.provider_observation_health_v356 to service_role;