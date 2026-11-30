create or replace view ravemap_quality_private.regional_publish_candidates_v387 with (security_invoker=true) as
 WITH latest AS (
         SELECT DISTINCT ON (openagenda_raw_v351.agenda_uid, openagenda_raw_v351.event_uid) openagenda_raw_v351.id,
            openagenda_raw_v351.agenda_uid,
            openagenda_raw_v351.event_uid,
            openagenda_raw_v351.payload,
            openagenda_raw_v351.fingerprint,
            openagenda_raw_v351.observed_at
           FROM ravemap_quality_private.openagenda_raw_v351
          ORDER BY openagenda_raw_v351.agenda_uid, openagenda_raw_v351.event_uid, openagenda_raw_v351.observed_at DESC, openagenda_raw_v351.id DESC
        ), c AS (
         SELECT e.id AS event_id,
            r.id AS observation_id,
            r.agenda_uid,
            r.event_uid,
            r.observed_at,
            r.payload ->> 'canonicalUrl'::text AS original_url,
            r.payload #>> '{rights,licensor,name}'::text[] AS licensor,
            r.payload #>> '{nextTiming,id}'::text[] AS timing_id
           FROM latest r
             JOIN source_agendas a ON a.external_id = r.agenda_uid::text AND a.provider = 'openagenda'::text AND a.enabled AND a.title ~~ 'DataTourisme - Région%'::text
             JOIN event_sources es ON es.external_id = r.event_uid AND es.source_url = ((((('https://openagenda.com'::text || "substring"(r.payload #>> '{rights,publisher,url}'::text[], '^https://openagenda[.]com(/datatourisme-region-[a-z0-9-]+)/*$'::text)) || '/events/'::text) || r.event_uid) || '_'::text) || (r.payload ->> 'slug'::text))
             JOIN sources s ON s.id = es.source_id AND s.enabled AND s.name = 'openagenda.com'::text
             JOIN events e ON e.id = es.event_id
             JOIN venues v ON v.id = e.venue_id
          WHERE e.publication_status = 'review'::text AND e.visibility = 'private'::text AND e.verification = 'unverified'::text AND NOT e.classification_locked AND e.event_status = 'scheduled'::text AND e.end_at > now() AND r.observed_at > (now() - '2 days'::interval) AND (r.payload ->> 'status'::text) = '1'::text AND (r.payload #>> '{rights,license,id}'::text[]) = 'etalab-2.0'::text AND NULLIF(TRIM(BOTH FROM r.payload #>> '{rights,licensor,name}'::text[]), ''::text) IS NOT NULL AND (r.payload #>> '{rights,publisher,agendaUid}'::text[]) = r.agenda_uid::text AND (r.payload #>> '{originAgenda,uid}'::text[]) = r.agenda_uid::text AND (r.payload ->> 'canonicalUrl'::text) ~ '^https://data[.]datatourisme[.]fr/[A-Za-z0-9_-]+/[0-9a-f-]+/?$'::text AND e.title = TRIM(BOTH FROM r.payload #>> '{title,fr}'::text[]) AND v.city = TRIM(BOTH FROM r.payload #>> '{location,city}'::text[]) AND v.latitude >= 41::double precision AND v.latitude <= 52::double precision AND v.longitude >= '-6'::integer::double precision AND v.longitude <= 10::double precision AND (r.payload #>> '{location,latitude}'::text[]) ~ '^-?[0-9]+([.][0-9]+)?$'::text AND (r.payload #>> '{location,longitude}'::text[]) ~ '^-?[0-9]+([.][0-9]+)?$'::text AND v.latitude::text = (((r.payload #>> '{location,latitude}'::text[])::double precision)::text) AND v.longitude::text = (((r.payload #>> '{location,longitude}'::text[])::double precision)::text) AND (r.payload #>> '{location,deleted}'::text[]) IS DISTINCT FROM 'true'::text AND e.start_at = ravemap_quality_private.safe_timestamp_v369(r.payload #>> '{nextTiming,begin}'::text[]) AND e.end_at = ravemap_quality_private.safe_timestamp_v369(r.payload #>> '{nextTiming,end}'::text[]) AND NOT (EXISTS ( SELECT 1
                   FROM event_sources x
                  WHERE x.event_id = e.id AND x.id <> es.id))
        )
 SELECT event_id,
    observation_id,
    agenda_uid,
    event_uid,
    observed_at,
    original_url,
    licensor,
    timing_id
   FROM c
  WHERE (event_id IN ( SELECT c_1.event_id
           FROM c c_1
          GROUP BY c_1.event_id
         HAVING count(*) = 1));
CREATE OR REPLACE FUNCTION ravemap_quality_private.publish_regional_v387()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer;
begin
perform pg_catalog.pg_advisory_xact_lock(726391::bigint);
update public.events e set publication_status='published',visibility='public',verification='official_source',checked_at=c.observed_at,attribute_provenance=e.attribute_provenance||jsonb_build_object('regional_openagenda_v387',jsonb_build_object('method','regional_v387','license','etalab-2.0','provider','OpenAgenda / DATAtourisme','licensor',c.licensor,'original_url',c.original_url,'observation_id',c.observation_id,'agenda_uid',c.agenda_uid,'event_uid',c.event_uid,'timing_id',c.timing_id,'observed_at',c.observed_at))
from ravemap_quality_private.regional_publish_candidates_v387 c where e.id=c.event_id and e.publication_status='review' and not exists(select 1 from public.events other join public.venues ov on ov.id=other.venue_id join public.venues ev on ev.id=e.venue_id where other.id<>e.id and other.publication_status='published' and other.event_status='scheduled' and public.ravemap_normalize(other.title)=public.ravemap_normalize(e.title) and public.ravemap_normalize(ov.city)=public.ravemap_normalize(ev.city) and other.start_at=e.start_at);
get diagnostics n=row_count;return n;
end $function$;
revoke all on ravemap_quality_private.regional_publish_candidates_v387 from public,anon,authenticated;
revoke all on function ravemap_quality_private.publish_regional_v387() from public,anon,authenticated;
select cron.schedule('ravemap-v387-regional-publish','2-59/10 * * * *','select ravemap_quality_private.publish_regional_v387();');