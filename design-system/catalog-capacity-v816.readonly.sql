-- V81.6: one aggregate snapshot; no raw payload exported, no mutations.
WITH catalog AS (
 SELECT count(*) AS total_rows,count(*) FILTER(WHERE publication_status='published' AND visibility='public' AND event_status='scheduled' AND start_at IS NOT NULL AND (end_at IS NULL OR end_at>=start_at) AND coalesce(end_at,start_at)>now()) AS active,count(*) FILTER(WHERE publication_status='published' AND visibility='public' AND event_status='scheduled' AND coalesce(end_at,start_at)<=now()) AS expired FROM public.events
), robots AS (
 SELECT count(*) AS automatic,count(*) FILTER(WHERE next_sync_at<=now()) AS due,count(*) FILTER(WHERE sync_cursor IS NOT NULL) AS resumable,count(*) FILTER(WHERE sync_locked_until>now()) AS locked,count(*) FILTER(WHERE consecutive_failures>0) AS failing FROM public.source_agendas WHERE enabled AND automatic_sync AND provider='openagenda'
), runs AS (
 SELECT count(*) AS runs,count(*) FILTER(WHERE status='failed') AS failed,coalesce(sum(imported),0) AS imported,coalesce(sum(detected),0) AS detected,coalesce(sum(duplicates),0) AS duplicates,percentile_cont(0.95) WITHIN GROUP (ORDER BY extract(epoch FROM finished_at-started_at)) AS p95_seconds FROM public.source_sync_runs WHERE provider='openagenda' AND started_at>=now()-interval '7 days' AND finished_at IS NOT NULL
), capacity AS (
 SELECT pg_database_size(current_database()) AS database_bytes,pg_total_relation_size('ravemap_quality_private.transverse_raw_v400') AS raw_bytes,pg_total_relation_size('ravemap_quality_private.transverse_review_v402') AS review_bytes,pg_total_relation_size('public.events') AS events_bytes,pg_total_relation_size('public.event_sources') AS event_sources_bytes
), redundancy AS (
 SELECT count(*) AS review_rows,count(*) FILTER(WHERE r.uid IS NULL) AS review_without_raw,count(*) FILTER(WHERE r.uid IS NOT NULL AND r.payload=q.payload) AS exact_matches,count(*) FILTER(WHERE r.uid IS NOT NULL AND r.payload IS DISTINCT FROM q.payload) AS differing,coalesce(sum(pg_column_size(q.payload)) FILTER(WHERE r.uid IS NOT NULL AND r.payload=q.payload),0) AS identical_review_payload_bytes FROM ravemap_quality_private.transverse_review_v402 q LEFT JOIN ravemap_quality_private.transverse_raw_v400 r ON r.uid=q.uid
) SELECT now() AS observed_at,catalog.*,robots.*,runs.*,capacity.*,redundancy.* FROM catalog CROSS JOIN robots CROSS JOIN runs CROSS JOIN capacity CROSS JOIN redundancy;
