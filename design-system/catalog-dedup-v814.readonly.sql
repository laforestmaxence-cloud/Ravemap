-- V81.4: review only; existing V350/V411/V412 evidence, no writes or merges.
-- One row per candidate pair, flags kept separate. Different starts never merged.
WITH active AS MATERIALIZED (
 SELECT e.id,e.title,e.start_at,e.end_at,e.venue_id,e.verification
 FROM public.events e
 WHERE e.publication_status='published' AND e.visibility='public' AND e.event_status='scheduled'
 AND e.start_at IS NOT NULL AND (e.end_at IS NULL OR e.end_at>=e.start_at)
 AND coalesce(e.end_at,e.start_at)>now()
), canonical AS (
 SELECT DISTINCT a.id,a.start_at,substring(s.source_url from '^https://(?:www\.)?openagenda\.com/[^/]+/events/([0-9]+)(?:_|/|$)') AS uid
 FROM active a JOIN public.event_sources s ON s.event_id=a.id
 WHERE s.source_url ~ '^https://(www\.)?openagenda\.com/'
), shared AS (
 SELECT x.id AS event_a,y.id AS event_b FROM canonical x JOIN canonical y ON x.uid=y.uid AND x.start_at=y.start_at AND x.id<y.id
), precise AS (
 SELECT a AS event_a,b AS event_b FROM ravemap_quality_private.catalog_duplicate_precise_v411 d
 CROSS JOIN LATERAL unnest(d.event_ids) AS a CROSS JOIN LATERAL unnest(d.event_ids) AS b WHERE a<b
), historic AS (
 SELECT least(m.event_a,m.event_b) AS event_a,greatest(m.event_a,m.event_b) AS event_b
 FROM ravemap_quality_private.matches_v350 m
 WHERE m.event_a<>m.event_b
), pairs AS (
 SELECT event_a,event_b FROM shared UNION SELECT event_a,event_b FROM precise UNION SELECT event_a,event_b FROM historic
), review AS (
 SELECT p.event_a,p.event_b,
 CASE WHEN a.start_at<>b.start_at THEN 'distinct_slot_or_time_conflict'
 WHEN a.end_at IS DISTINCT FROM b.end_at THEN 'same_start_end_conflict'
 WHEN EXISTS(SELECT 1 FROM shared s WHERE s.event_a=p.event_a AND s.event_b=p.event_b) THEN 'shared_openagenda_uid_review'
 WHEN EXISTS(SELECT 1 FROM precise s WHERE s.event_a=p.event_a AND s.event_b=p.event_b) THEN 'precise_match_review'
 ELSE 'same_time_review' END AS assessment,
 (SELECT count(DISTINCT es.source_id) FROM public.event_sources es WHERE es.event_id IN(p.event_a,p.event_b)) AS source_count
 FROM pairs p JOIN active a ON a.id=p.event_a JOIN active b ON b.id=p.event_b
)
SELECT assessment,count(*) AS pairs,count(*) FILTER(WHERE source_count>1) AS multiple_source_pairs
FROM review GROUP BY assessment ORDER BY assessment;
