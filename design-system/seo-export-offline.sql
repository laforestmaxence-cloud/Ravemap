-- DRAFT ONLY: execute solely against an isolated authorized database copy.
-- No grants, functions, writes or production connection.
BEGIN TRANSACTION READ ONLY;
SELECT e.id,e.venue_id,e.title,e.category_id,e.publication_status,e.visibility,e.event_status,e.start_at,e.end_at,
 jsonb_build_object('id',v.id,'city',v.city,'country_code',v.country_code,'latitude',v.latitude,'longitude',v.longitude) AS venues
FROM public.events e JOIN public.venues v ON v.id=e.venue_id
WHERE e.publication_status='published' AND e.visibility='public' AND e.event_status='scheduled';
SELECT DISTINCT g.venue_id,g.commune_code,g.result,g.latitude,g.longitude
FROM public.ravemap_v272_geo g JOIN public.venues v ON v.id=g.venue_id
JOIN public.events e ON e.venue_id=v.id
WHERE e.publication_status='published' AND e.visibility='public' AND e.event_status='scheduled'
AND g.result='matched' AND g.latitude=v.latitude AND g.longitude=v.longitude AND v.country_code='FR';
ROLLBACK;
