\set ON_ERROR_STOP on
\i /tmp/datatourisme-current-v589.sql

BEGIN;

GRANT USAGE ON SCHEMA ravemap_quality_private TO service_role;
GRANT SELECT ON public.ravemap_v273_feeds TO service_role;
ALTER ROLE service_role BYPASSRLS;
SET LOCAL ROLE service_role;

DO $$
DECLARE
  poi constant text := 'https://data.datatourisme.fr/1/abcd-1234';
  current_title text;
BEGIN
  IF public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-03', 'late')) <> 1 THEN
    RAISE EXCEPTION 'Late observation was not captured';
  END IF;
  SELECT payload->>'Nom_du_POI' INTO current_title
    FROM ravemap_quality_private.datatourisme_current_v589(poi);
  IF current_title IS DISTINCT FROM 'concurrent' THEN
    RAISE EXCEPTION 'Older observation replaced current source data: %', current_title;
  END IF;

  IF public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-04', 'same-day correction')) <> 1 THEN
    RAISE EXCEPTION 'Same-day correction was not captured';
  END IF;
  SELECT payload->>'Nom_du_POI' INTO current_title
    FROM ravemap_quality_private.datatourisme_current_v589(poi);
  IF current_title IS DISTINCT FROM 'same-day correction' THEN
    RAISE EXCEPTION 'Same-day correction was not selected: %', current_title;
  END IF;
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_current_v589('unknown'))
    OR EXISTS (SELECT FROM ravemap_quality_private.datatourisme_current_v589(NULL)) THEN
    RAISE EXCEPTION 'Unknown or absent URI returned an observation';
  END IF;
  IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354) <> 5
    OR (SELECT count(*) FROM ravemap_quality_private.datatourisme_changes_v355) <> 4 THEN
    RAISE EXCEPTION 'Raw observations or change history were lost';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme current observation: source date, same-day correction, history and missing URI';
END $$;

-- Temporary schema usage isolates the function ACL from the schema ACL.
RESET ROLE;
GRANT USAGE ON SCHEMA ravemap_quality_private TO anon, authenticated;
SET LOCAL ROLE anon;
DO $$
BEGIN
  PERFORM ravemap_quality_private.datatourisme_current_v589('unknown');
  RAISE EXCEPTION 'Anonymous role could read the current observation function';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  PERFORM ravemap_quality_private.datatourisme_current_v589('unknown');
  RAISE EXCEPTION 'Authenticated role could read the current observation function';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

ROLLBACK;
