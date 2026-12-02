-- Offline fixture or authorized isolated copy only.
BEGIN TRANSACTION READ ONLY;
SELECT jsonb_build_object('kind','event','data',jsonb_build_object('id',e.id,'venue_id',e.venue_id,'title',e.title,'category_id',e.category_id,'publication_status',e.publication_status,'visibility',e.visibility,'event_status',e.event_status,'start_at',e.start_at,'end_at',e.end_at,'venues',jsonb_build_object('id',v.id,'city',v.city,'country_code',v.country_code,'latitude',v.latitude,'longitude',v.longitude)))
FROM public.events e JOIN public.venues v ON v.id=e.venue_id
WHERE e.publication_status='published' AND e.visibility='public' AND e.event_status='scheduled';
SELECT DISTINCT jsonb_build_object('kind','geo','data',jsonb_build_object('venue_id',g.venue_id,'commune_code',g.commune_code,'result',g.result,'latitude',g.latitude,'longitude',g.longitude))
FROM public.ravemap_v272_geo g JOIN public.venues v ON v.id=g.venue_id JOIN public.events e ON e.venue_id=v.id
WHERE e.publication_status='published' AND e.visibility='public' AND e.event_status='scheduled' AND g.result='matched' AND g.latitude=v.latitude AND g.longitude=v.longitude AND v.country_code='FR';
ROLLBACK;
