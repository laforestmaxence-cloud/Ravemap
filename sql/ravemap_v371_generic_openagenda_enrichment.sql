create view ravemap_quality_private.openagenda_matches_v371 with (security_invoker=true) as
with latest as (select distinct on(agenda_uid,event_uid) id,agenda_uid,event_uid,payload,observed_at from ravemap_quality_private.openagenda_raw_v351 order by agenda_uid,event_uid,id desc),
candidates as (select distinct e.id event_id,l.id observation_id,l.agenda_uid,l.event_uid,l.payload,l.observed_at,es.source_url
from latest l join public.event_sources es on es.external_id=l.event_uid join public.sources s on s.id=es.source_id and s.name='openagenda.com' join public.events e on e.id=es.event_id
where e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and e.verification is distinct from 'organizer_confirmed' and coalesce(e.end_at,e.start_at)>=now()
and lower(trim(coalesce(l.payload#>>'{rights,license,id}',case when jsonb_typeof(l.payload#>'{rights,license}')='string' then l.payload#>>'{rights,license}' end)))='etalab-2.0'
and l.payload->'status'='1'::jsonb and l.payload#>>'{title,fr}'=e.title and l.payload->>'canonicalUrl'=es.source_url and l.observed_at>now()-interval '7 days')
select * from candidates c where (select count(*) from candidates d where d.event_id=c.event_id)=1;
revoke all on ravemap_quality_private.openagenda_matches_v371 from public,anon,authenticated;
create function ravemap_quality_private.enrich_openagenda_v371() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer; removed integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(371371) then return 0;end if;
update public.events e set attribute_provenance=e.attribute_provenance-'openagenda_details' where e.attribute_provenance#>>'{openagenda_details,method}'='openagenda_v371' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.openagenda_matches_v371 m where m.event_id=e.id);
get diagnostics removed=row_count;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('openagenda_details',jsonb_build_object('method','openagenda_v371','provider','OpenAgenda','license','etalab-2.0','licensor',m.payload#>>'{rights,licensor,name}','publisher',m.payload#>>'{rights,publisher,name}','source_url',m.source_url,'observation_id',m.observation_id,'agenda_uid',m.agenda_uid,'event_uid',m.event_uid,'observed_at',m.observed_at,'values',jsonb_strip_nulls(jsonb_build_object('keywords',case when jsonb_typeof(m.payload#>'{keywords,fr}')='array' then m.payload#>'{keywords,fr}' end,'timezone',case when exists(select 1 from pg_catalog.pg_timezone_names z where z.name=m.payload->>'timezone') then m.payload->>'timezone' end,'attendance_mode_code',case when jsonb_typeof(m.payload->'attendanceMode')='number' then m.payload->'attendanceMode' end))))
from ravemap_quality_private.openagenda_matches_v371 m where e.id=m.event_id and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'openagenda_details' or (e.attribute_provenance#>>'{openagenda_details,method}'='openagenda_v371' and e.attribute_provenance#>>'{openagenda_details,observation_id}' is distinct from m.observation_id::text));
get diagnostics n=row_count;return n+removed;
end $$;
revoke all on function ravemap_quality_private.enrich_openagenda_v371() from public,anon,authenticated;
select cron.schedule('ravemap-v371-openagenda-enrich','7,37 * * * *','select ravemap_quality_private.enrich_openagenda_v371();');
select ravemap_quality_private.enrich_openagenda_v371();