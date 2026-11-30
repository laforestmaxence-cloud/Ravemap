-- Economy workers: installed disabled. Do not enable until Disk IO recovery and indexes verified.
create table ravemap_quality_private.enrich_cursor_economy_v426(worker text primary key,enabled boolean not null default false,last_id uuid,last_run timestamptz);
alter table ravemap_quality_private.enrich_cursor_economy_v426 enable row level security;
revoke all on ravemap_quality_private.enrich_cursor_economy_v426 from public,anon,authenticated;
insert into ravemap_quality_private.enrich_cursor_economy_v426(worker) values('openagenda'),('nantes');
create or replace function ravemap_quality_private.openagenda_match_one_v426(p_event uuid) returns setof ravemap_quality_private.openagenda_matches_v371 language sql stable security invoker set search_path='' as $body$
WITH latest AS (
         SELECT DISTINCT ON (openagenda_raw_v351.agenda_uid, openagenda_raw_v351.event_uid) openagenda_raw_v351.id,
            openagenda_raw_v351.agenda_uid,
            openagenda_raw_v351.event_uid,
            openagenda_raw_v351.payload,
            openagenda_raw_v351.observed_at
           FROM ravemap_quality_private.openagenda_raw_v351 WHERE event_uid IN (SELECT es.external_id FROM public.event_sources es JOIN public.sources s ON s.id=es.source_id WHERE es.event_id=p_event AND s.name='openagenda.com') ORDER BY openagenda_raw_v351.agenda_uid, openagenda_raw_v351.event_uid, openagenda_raw_v351.id DESC
        ), candidates AS (
         SELECT DISTINCT e.id AS event_id,
            l.id AS observation_id,
            l.agenda_uid,
            l.event_uid,
            l.payload,
            l.observed_at,
            es.source_url
           FROM latest l
             JOIN public.event_sources es ON es.external_id = l.event_uid
             JOIN public.sources s ON s.id = es.source_id AND s.name = 'openagenda.com'::text
             JOIN public.events e ON e.id = es.event_id
          WHERE e.id=p_event AND e.publication_status = 'published'::text AND e.visibility = 'public'::text AND e.event_status = 'scheduled'::text AND e.verification IS DISTINCT FROM 'organizer_confirmed'::text AND COALESCE(e.end_at, e.start_at) >= now() AND lower(TRIM(BOTH FROM COALESCE(l.payload #>> '{rights,license,id}'::text[],
                CASE
                    WHEN jsonb_typeof(l.payload #> '{rights,license}'::text[]) = 'string'::text THEN l.payload #>> '{rights,license}'::text[]
                    ELSE NULL::text
                END))) = 'etalab-2.0'::text AND (l.payload -> 'status'::text) = '1'::jsonb AND (l.payload #>> '{title,fr}'::text[]) = e.title AND (l.payload ->> 'canonicalUrl'::text) = es.source_url AND l.observed_at > (now() - '7 days'::interval)
        )
 SELECT event_id,
    observation_id,
    agenda_uid,
    event_uid,
    payload,
    observed_at,
    source_url
   FROM candidates c
  WHERE (( SELECT count(*) AS count
           FROM candidates d
          WHERE d.event_id = c.event_id)) = 1
$body$;
revoke all on function ravemap_quality_private.openagenda_match_one_v426(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.nantes_match_one_v426(p_event uuid) returns setof ravemap_quality_private.nantes_matches_v366 language sql stable security invoker set search_path='' as $body$
WITH latest AS (
         SELECT DISTINCT ON (openagenda_raw_v351.event_uid) openagenda_raw_v351.event_uid,
            openagenda_raw_v351.payload
           FROM ravemap_quality_private.openagenda_raw_v351
          WHERE openagenda_raw_v351.agenda_uid = 82470621 AND event_uid IN (SELECT es.external_id FROM public.event_sources es JOIN public.sources s ON s.id=es.source_id WHERE es.event_id=p_event AND s.name='openagenda.com')
          ORDER BY openagenda_raw_v351.event_uid, openagenda_raw_v351.id DESC
        ), candidates AS (
         SELECT DISTINCT e.id AS event_id,
            n.occurrence_id,
            n.payload,
            n.observed_at
           FROM public.events e
             JOIN public.event_sources es ON es.event_id = e.id
             JOIN public.sources s ON s.id = es.source_id AND s.name = 'openagenda.com'::text
             JOIN latest l ON l.event_uid = es.external_id
             JOIN ravemap_quality_private.nantes_rows_v366 n ON (n.payload ->> 'lien_agenda'::text) = ('https://openagenda.com/fr/nantesmetropole/events/'::text || (l.payload ->> 'slug'::text)) AND (n.payload ->> 'nom'::text) = (l.payload #>> '{title,fr}'::text[]) AND (n.payload ->> 'date'::text) = to_char((e.start_at AT TIME ZONE 'Europe/Paris'::text), 'YYYY-MM-DD'::text) AND (n.payload ->> 'heure_debut'::text) = to_char((e.start_at AT TIME ZONE 'Europe/Paris'::text), 'HH24:MI'::text)
          WHERE e.id=p_event AND e.publication_status = 'published'::text AND e.event_status = 'scheduled'::text AND e.start_at >= now() AND e.verification IS DISTINCT FROM 'organizer_confirmed'::text AND (n.payload ->> 'annule'::text) = 'non'::text AND (n.payload ->> 'reporte'::text) = 'non'::text AND n.observed_at > (now() - '2 days'::interval)
        )
 SELECT event_id,
    occurrence_id,
    payload,
    observed_at
   FROM candidates c
  WHERE (( SELECT count(*) AS count
           FROM candidates d
          WHERE d.event_id = c.event_id)) = 1
$body$;
revoke all on function ravemap_quality_private.nantes_match_one_v426(uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.enrich_openagenda_one_v426(p_event uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer; removed integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(371371) then return 0;end if;
update public.events e set attribute_provenance=e.attribute_provenance-'openagenda_details' where e.id=p_event and e.attribute_provenance#>>'{openagenda_details,method}'='openagenda_v371' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.openagenda_match_one_v426(p_event) m where m.event_id=e.id);
get diagnostics removed=row_count;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('openagenda_details',jsonb_build_object('method','openagenda_v371','provider','OpenAgenda','license','etalab-2.0','licensor',m.payload#>>'{rights,licensor,name}','publisher',m.payload#>>'{rights,publisher,name}','source_url',m.source_url,'observation_id',m.observation_id,'agenda_uid',m.agenda_uid,'event_uid',m.event_uid,'observed_at',m.observed_at,'values',jsonb_strip_nulls(jsonb_build_object('keywords',case when jsonb_typeof(m.payload#>'{keywords,fr}')='array' then m.payload#>'{keywords,fr}' end,'timezone',case when exists(select 1 from pg_catalog.pg_timezone_names z where z.name=m.payload->>'timezone') then m.payload->>'timezone' end,'attendance_mode_code',case when jsonb_typeof(m.payload->'attendanceMode')='number' then m.payload->'attendanceMode' end))))
from ravemap_quality_private.openagenda_match_one_v426(p_event) m where e.id=m.event_id and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'openagenda_details' or (e.attribute_provenance#>>'{openagenda_details,method}'='openagenda_v371' and e.attribute_provenance#>>'{openagenda_details,observation_id}' is distinct from m.observation_id::text));
get diagnostics n=row_count;return n+removed;
end $function$;
revoke all on function ravemap_quality_private.enrich_openagenda_one_v426(uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.enrich_nantes_one_v426(p_event uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(366366) then return 0;end if;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)-'nantes_details',wheelchair_accessible=case when e.attribute_provenance#>>'{wheelchair_accessible,method}'='nantes_v366' and e.wheelchair_accessible is true then null else e.wheelchair_accessible end
where e.id=p_event and e.attribute_provenance?'nantes_details' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.nantes_match_one_v426(p_event) m where m.event_id=e.id);
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('nantes_details',jsonb_build_object('method','nantes_v366','provider','Nantes Métropole','license','etalab-2.0','dataset','https://data.nantesmetropole.fr/explore/dataset/244400404_agenda-evenements-nantes-metropole_v3/','occurrence_id',m.occurrence_id,'observed_at',m.observed_at,'source_url',m.payload->>'lien_agenda','values',jsonb_strip_nulls(jsonb_build_object('accessibility',jsonb_strip_nulls(jsonb_build_object('motor',case when m.payload->>'h_moteur'='oui' then true end,'visual',case when m.payload->>'h_visuel'='oui' then true end,'hearing',case when m.payload->>'h_auditif'='oui' then true end,'lsf',case when m.payload->>'h_lsf'='oui' then true end,'hyperacusis',case when m.payload->>'h_hyperacousie'='oui' then true end,'psychological',case when m.payload->>'h_psychique'='oui' then true end,'intellectual',case when m.payload->>'h_intellectuel'='oui' then true end)),'tariff_text',m.payload->'precisions_tarifs_evt','audience',m.payload->'precisions_public','themes',m.payload->'themes_libelles','types',m.payload->'types_libelles'))))
from ravemap_quality_private.nantes_match_one_v426(p_event) m where e.id=m.event_id and (e.attribute_provenance#>>'{nantes_details,observed_at}' is distinct from to_jsonb(m.observed_at)#>>'{}');
get diagnostics n=row_count;
return n;
end $function$;
revoke all on function ravemap_quality_private.enrich_nantes_one_v426(uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.enrich_motor_one_v426(p_event uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer; cleared integer;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(367367) then return 0;end if;
 update public.events e set wheelchair_accessible=null,attribute_provenance=e.attribute_provenance-'wheelchair_accessible'
 where e.id=p_event and e.verification is distinct from 'organizer_confirmed' and e.wheelchair_accessible is true and e.attribute_provenance#>>'{wheelchair_accessible,method}'='nantes_v367'
 and not exists(select 1 from ravemap_quality_private.nantes_match_one_v426(p_event) m where m.event_id=e.id and m.payload->>'h_moteur'='oui');
 get diagnostics cleared=row_count;
 update public.events e set wheelchair_accessible=true,attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('wheelchair_accessible',jsonb_build_object('method','nantes_v367','provider','Nantes Métropole','license','etalab-2.0','occurrence_id',m.occurrence_id,'observed_at',m.observed_at,'source_url',m.payload->>'lien_agenda','field','h_moteur','value','oui'))
 from ravemap_quality_private.nantes_match_one_v426(p_event) m where e.id=m.event_id and m.payload->>'h_moteur'='oui' and e.verification is distinct from 'organizer_confirmed' and e.wheelchair_accessible is null and not coalesce(e.attribute_provenance,'{}'::jsonb)?'wheelchair_accessible';
 get diagnostics n=row_count;return n+cleared;
end $function$;
revoke all on function ravemap_quality_private.enrich_motor_one_v426(uuid) from public,anon,authenticated;

create or replace function ravemap_quality_private.enrich_economy_v426(p_worker text) returns integer language plpgsql security invoker set search_path='' as $$
declare c record;r record;n integer:=0;seen integer:=0;
begin
if p_worker not in ('openagenda','nantes') then raise exception 'unknown worker';end if;
select * into c from ravemap_quality_private.enrich_cursor_economy_v426 where worker=p_worker and enabled for update skip locked;
if not found then return 0;end if;
for r in select id from public.events where (c.last_id is null or id>c.last_id) order by id limit 5 loop
if p_worker='openagenda' then n:=n+ravemap_quality_private.enrich_openagenda_one_v426(r.id);
else n:=n+ravemap_quality_private.enrich_nantes_one_v426(r.id)+ravemap_quality_private.enrich_motor_one_v426(r.id);end if;
c.last_id:=r.id;seen:=seen+1;
end loop;
update ravemap_quality_private.enrich_cursor_economy_v426 set last_id=case when seen<5 then null else c.last_id end,last_run=now() where worker=p_worker;
return n;
end $$;
revoke all on function ravemap_quality_private.enrich_economy_v426(text) from public,anon,authenticated;
