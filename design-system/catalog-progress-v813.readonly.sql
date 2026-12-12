-- V81.3/4: read-only catalogue and historic robot measurement; never execute writes.
BEGIN READ ONLY;
WITH a AS (SELECT * FROM public.events WHERE publication_status='published' AND visibility='public' AND event_status='scheduled')
SELECT now() AS observed_at,count(*) FILTER(WHERE start_at IS NOT NULL AND (end_at IS NULL OR end_at>=start_at) AND coalesce(end_at,start_at)>now()) AS active_occurrences,
count(*) FILTER(WHERE coalesce(end_at,start_at)<=now()) AS expired_public_scheduled,
count(*) FILTER(WHERE start_at IS NULL OR end_at<start_at) AS ambiguous_dates
FROM a;
SELECT count(*) AS precise_candidate_groups,coalesce(sum(occurrences-1),0) AS precise_candidate_excess FROM ravemap_quality_private.catalog_duplicate_precise_v411;
WITH active AS (SELECT id,start_at FROM public.events WHERE publication_status='published' AND visibility='public' AND event_status='scheduled' AND start_at IS NOT NULL AND (end_at IS NULL OR end_at>=start_at) AND coalesce(end_at,start_at)>now()), groups AS (SELECT s.source_id,s.external_id,a.start_at,count(DISTINCT a.id) n FROM active a JOIN public.event_sources s ON s.event_id=a.id WHERE nullif(trim(s.external_id),'') IS NOT NULL GROUP BY 1,2,3 HAVING count(DISTINCT a.id)>1)
SELECT count(*) AS identity_candidate_groups,coalesce(sum(n-1),0) AS identity_candidate_excess FROM groups;
SELECT provider,count(*) AS agendas,count(*) FILTER(WHERE enabled AND automatic_sync) AS automatic,count(*) FILTER(WHERE enabled AND automatic_sync AND next_sync_at<=now()) AS due FROM public.source_agendas GROUP BY provider;
SELECT enabled,max_sources_per_run,max_events_per_run,lock_minutes,last_run_at FROM public.sync_settings;
SELECT provider,status,count(*) AS runs,sum(imported) AS imported,sum(duplicates) AS duplicates,sum(rejected) AS rejected,sum(errors) AS errors FROM public.source_sync_runs WHERE started_at>=now()-interval '7 days' GROUP BY provider,status;
ROLLBACK;
