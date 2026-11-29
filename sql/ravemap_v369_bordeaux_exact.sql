create function ravemap_quality_private.safe_timestamp_v369(v text) returns timestamptz language plpgsql stable security invoker set search_path='' as $$
begin if v is null or v !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:' then return null;end if;return v::timestamptz;exception when others then return null;end $$;
create function ravemap_quality_private.scheduled_v369(v jsonb) returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare j jsonb;begin j:=case when jsonb_typeof(v)='string' then (v#>>'{}')::jsonb else v end;return coalesce(j->>'id'='1',false);exception when others then return false;end $$;
create view ravemap_quality_private.bordeaux_matches_v369 with (security_invoker=true) as
select distinct e.id event_id,r.external_id,r.payload,r.observed_at
from ravemap_quality_private.territory_rows_v368 r join public.event_sources es on es.external_id=r.external_id join public.sources s on s.id=es.source_id and s.name='openagenda.com' join public.events e on e.id=es.event_id
where r.source_id='bordeaux' and r.payload->>'title'=e.title and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and e.verification is distinct from 'organizer_confirmed' and e.start_at>=now() and r.observed_at>now()-interval '2 days'
and ravemap_quality_private.scheduled_v369(r.payload->'status')
and e.start_at=ravemap_quality_private.safe_timestamp_v369(r.payload->>'first_start') and e.end_at=ravemap_quality_private.safe_timestamp_v369(r.payload->>'last_end');
revoke all on ravemap_quality_private.bordeaux_matches_v369 from public,anon,authenticated;
create function ravemap_quality_private.enrich_bordeaux_v369() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;removed integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(369369) then return 0;end if;
update public.events e set attribute_provenance=e.attribute_provenance-'bordeaux_details' where e.attribute_provenance#>>'{bordeaux_details,method}'='bordeaux_v369' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.bordeaux_matches_v369 m where m.event_id=e.id);
get diagnostics removed=row_count;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('bordeaux_details',jsonb_build_object('method','bordeaux_v369','provider','Bordeaux Métropole','license','Licence Ouverte','dataset','https://opendata.bordeaux-metropole.fr/explore/dataset/met_agenda/','external_id',m.external_id,'observed_at',m.observed_at,'values',jsonb_strip_nulls(jsonb_build_object('tariff_text',m.payload->'conditions','accessibility_labels',m.payload->'accessibility','age_min',m.payload->'age_min','age_max',m.payload->'age_max','keywords',m.payload->'keywords'))))
from ravemap_quality_private.bordeaux_matches_v369 m where e.id=m.event_id and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'bordeaux_details' or (e.attribute_provenance#>>'{bordeaux_details,method}'='bordeaux_v369' and e.attribute_provenance#>>'{bordeaux_details,observed_at}' is distinct from to_jsonb(m.observed_at)#>>'{}'));
get diagnostics n=row_count;return n+removed;
end $$;
revoke all on function ravemap_quality_private.safe_timestamp_v369(text),ravemap_quality_private.scheduled_v369(jsonb),ravemap_quality_private.enrich_bordeaux_v369() from public,anon,authenticated;
select cron.schedule('ravemap-v369-bordeaux-enrich','4-59/5 * * * *','select ravemap_quality_private.enrich_bordeaux_v369();');
select ravemap_quality_private.enrich_bordeaux_v369();