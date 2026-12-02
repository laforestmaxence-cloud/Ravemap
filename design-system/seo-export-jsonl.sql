-- One snapshot from an isolated catalogue. A completion record distinguishes
-- a deliberately empty full export from an empty or truncated input stream.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
WITH allowed AS (
  SELECT e.id, e.venue_id, e.title, e.category_id, c.label AS category_label,
         e.publication_status, e.visibility, e.event_status, e.start_at, e.end_at,
         v.id AS joined_venue, v.city, v.country_code, v.latitude, v.longitude
  FROM public.events e
  LEFT JOIN public.venues v ON v.id = e.venue_id
  LEFT JOIN public.categories c ON c.id = e.category_id
  WHERE e.publication_status = 'published' AND e.visibility = 'public' AND e.event_status = 'scheduled'
), event_rows AS (
  SELECT id, jsonb_build_object('kind', 'event', 'data', jsonb_build_object(
    'id', id, 'venue_id', venue_id, 'title', title, 'category_id', category_id, 'category_label', category_label,
    'publication_status', publication_status, 'visibility', visibility, 'event_status', event_status,
    'start_at', start_at, 'end_at', end_at, 'venues', jsonb_build_object(
       'id', joined_venue, 'city', city, 'country_code', country_code, 'latitude', latitude, 'longitude', longitude))) AS value
  FROM allowed
), geo_rows AS (
  SELECT g.venue_id AS id, jsonb_build_object('kind', 'geo', 'data', jsonb_build_object(
    'venue_id', g.venue_id, 'commune_code', g.commune_code, 'result', g.result,
    'latitude', g.latitude, 'longitude', g.longitude, 'region_code', t.code, 'region_name', t.name)) AS value
  FROM public.ravemap_v272_geo g
  LEFT JOIN public.ravemap_v272_territories t ON t.kind = 'region' AND t.code = g.region_code
  WHERE g.result = 'matched' AND EXISTS (
    SELECT 1 FROM allowed a WHERE a.joined_venue = g.venue_id AND a.country_code = 'FR'
      AND a.latitude = g.latitude AND a.longitude = g.longitude
  )
), records AS (
  SELECT 1 AS position, id, value FROM event_rows
  UNION ALL SELECT 2, id, value FROM geo_rows
  UNION ALL SELECT 3, NULL, jsonb_build_object('kind', 'complete', 'data', jsonb_build_object(
      'version', 1, 'events', (SELECT count(*) FROM event_rows), 'geography', (SELECT count(*) FROM geo_rows)))
)
SELECT value FROM records ORDER BY position, id;
ROLLBACK;
