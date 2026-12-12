-- V818 read-only dependency inventory, no definitions or payloads exported.
SELECT n.nspname AS schema,p.proname AS name,pg_get_function_identity_arguments(p.oid) AS arguments
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname IN ('public','ravemap_quality_private') AND p.prokind='f'
AND (p.prosrc ILIKE '%transverse_raw_v400%' OR p.prosrc ILIKE '%transverse_review_v402%') ORDER BY 1,2,3;
SELECT n.nspname AS schema,c.relname AS relation,t.tgname AS trigger
FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='ravemap_quality_private' AND c.relname IN ('transverse_raw_v400','transverse_review_v402') AND NOT t.tgisinternal ORDER BY 2,3;
-- JSONB text equality is deliberately stronger than semantic equality.
SELECT count(*) AS joined,count(*) FILTER(WHERE r.payload::text=q.payload::text) AS exact_text,
 count(*) FILTER(WHERE r.payload=q.payload AND r.payload::text<>q.payload::text) AS equal_jsonb_not_text,
 coalesce(sum(pg_column_size(q.payload)) FILTER(WHERE r.payload::text=q.payload::text),0) AS identical_bytes
FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid);
