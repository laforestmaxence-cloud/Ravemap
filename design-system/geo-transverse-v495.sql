-- OFFLINE ONLY. Run in disposable PostgreSQL, never on production.
CREATE FUNCTION pg_temp.location_allowed_v495(l jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
 SELECT CASE WHEN jsonb_typeof(l) IS DISTINCT FROM 'object' THEN false
 WHEN l ? 'deleted' AND l->'deleted' IS DISTINCT FROM 'false'::jsonb THEN false
 ELSE coalesce(l->>'uid' ~ '^[1-9][0-9]*$'
 AND nullif(trim(l->>'name'),'') IS NOT NULL
 AND nullif(trim(l->>'city'),'') IS NOT NULL
 AND nullif(trim(l->>'address'),'') IS NOT NULL
 AND l->>'countryCode'='FR' AND l->>'timezone'='Europe/Paris'
 AND CASE WHEN jsonb_typeof(l->'latitude')='number' AND jsonb_typeof(l->'longitude')='number'
 THEN (l->>'latitude')::numeric BETWEEN 41 AND 52 AND (l->>'longitude')::numeric BETWEEN -6 AND 10 ELSE false END,false) END
$$;
-- Conservative: compare normalized terminal postal city; unresolved formats require review.
CREATE FUNCTION pg_temp.city_key_v495(s text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
 SELECT trim(regexp_replace(translate(replace(replace(lower(coalesce(s,'')),'œ','oe'),'æ','ae'),'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ','aaaaaaceeeeiiiinooooouuuuyy'),'[^a-z0-9]+',' ','g'))
$$;
CREATE FUNCTION pg_temp.geo_pass_v495(l jsonb) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
 SELECT coalesce(pg_temp.location_allowed_v495(l) AND
 pg_temp.city_key_v495(l->>'city') = regexp_replace(pg_temp.city_key_v495((regexp_match(l->>'address','(?:^|[^0-9])[0-9]{5}[[:space:]]+([^,;]+)[[:space:]]*$'))[1]),' cedex( [0-9]+)?$','')
 AND (l->>'address') ~ '[0-9]{5}[[:space:]]+[^,;]+[[:space:]]*$',false)
$$;
-- Integration candidate: add geo_pass equivalent in private publisher BEFORE venue/event insert.
-- Review queue disposition and parity with JS before migration; do not silently delete blocked jobs.
