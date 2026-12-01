\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE public.ravemap_v273_feeds ADD COLUMN next_page integer DEFAULT 1,
  ADD COLUMN checked_at timestamptz;
CREATE TABLE public.sync_settings(id integer PRIMARY KEY, enabled boolean);
INSERT INTO public.sync_settings VALUES (1, true);
CREATE FUNCTION public.is_ravemap_admin() RETURNS boolean LANGUAGE sql AS 'SELECT false';
CREATE TABLE public.events(id uuid PRIMARY KEY, start_at timestamptz, publication_status text, visibility text);
CREATE TABLE public.ravemap_v274_date_precision(event_id uuid, source_uri text, local_date date, precision text);
ALTER TABLE public.ravemap_v274_date_precision ENABLE ROW LEVEL SECURITY;
\i /tmp/v27.5-periods.sql
\i /tmp/v27.6-occurrence-identity.sql
\i /tmp/v27.6-period-policies.sql
\i /tmp/v28.1-batched-import.sql
\i /tmp/datatourisme-finish-v590.sql
\i /tmp/datatourisme-page-v591.sql

GRANT USAGE ON SCHEMA ravemap_quality_private TO service_role;
GRANT SELECT, UPDATE ON public.ravemap_v273_feeds TO service_role;
GRANT SELECT ON public.sync_settings TO service_role;
ALTER ROLE service_role BYPASSRLS;

CREATE FUNCTION public.item_v591(raw jsonb, first_day text) RETURNS jsonb
LANGUAGE sql AS $$
  SELECT jsonb_build_object(
    'observation', raw, 'start', first_day, 'end', (first_day::date + 1)::text,
    'updated', raw->>'Date_de_mise_a_jour', 'producer', raw->>'Createur_de_la_donnee',
    'event', jsonb_build_object('source_url', raw->>'URI_ID_du_POI',
      'title', raw->>'Nom_du_POI', 'city', 'Fixture', 'latitude', 48, 'longitude', 2)
  )
$$;

SET LOCAL ROLE service_role;
DO $$
DECLARE
  worker constant uuid := 'ab000000-0000-0000-0000-000000000001';
  fresh jsonb := (public.fixture_v588('2026-03-01', 'fresh')->0) ||
    jsonb_build_object('Periodes_regroupees', '2027-01-01<->2027-01-02');
  old jsonb := (public.fixture_v588('2026-02-01', 'late')->0) ||
    jsonb_build_object('Periodes_regroupees', '2027-02-01<->2027-02-02');
  next_row jsonb := (public.fixture_v588('2026-04-01', 'next')->0) ||
    jsonb_build_object('Periodes_regroupees', '2027-03-01<->2027-03-02');
  first_item jsonb := public.item_v591(fresh, '2027-01-01');
  next_item jsonb := public.item_v591(next_row, '2027-03-01');
BEGIN
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'claim page 1'; END IF;
  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh),
      jsonb_build_array(public.item_v591(fresh, '2027-06-01')));
    RAISE EXCEPTION 'expected mismatched period to fail';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  IF public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh, old),
    jsonb_build_array(first_item, public.item_v591(old, '2027-02-01'))) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'expected one accepted period';
  END IF;
  IF (SELECT count(*) FROM public.ravemap_v275_periods) <> 1
    OR NOT EXISTS (SELECT FROM public.ravemap_v275_periods WHERE title = 'fresh') THEN
    RAISE EXCEPTION 'older observation reached periods';
  END IF;
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'claim page 2'; END IF;

  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 2, 3, jsonb_build_array(next_row),
      jsonb_build_array(next_item, jsonb_set(next_item, '{event,latitude}', '"invalid"')));
    RAISE EXCEPTION 'expected batch failure';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'DATAtourisme batch failed' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = next_row)
    OR EXISTS (SELECT FROM public.ravemap_v275_periods WHERE title = 'next')
    OR NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 2 AND worker_token = worker) THEN
    RAISE EXCEPTION 'failed page left partial changes';
  END IF;
  IF public.ravemap_datatourisme_page_v591(worker, 2, 3, jsonb_build_array(next_row),
    jsonb_build_array(next_item)) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'retry did not complete';
  END IF;
  IF (SELECT count(*) FROM public.ravemap_v275_periods WHERE title = 'next') <> 1
    OR (SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = next_row) <> 1
    OR NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 3 AND worker_token IS NULL) THEN
    RAISE EXCEPTION 'retry did not commit exactly one period and one observation';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme atomic page: freshness, rollback after partial write and retry';
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF EXISTS (SELECT source_uri FROM public.ravemap_v275_periods) THEN
    RAISE EXCEPTION 'review period became visible to anonymous users';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme staged periods remain private';
END $$;
RESET ROLE;
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.ravemap_datatourisme_page_v591(uuid,integer,integer,jsonb,jsonb)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.ravemap_datatourisme_page_v591(uuid,integer,integer,jsonb,jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'unexpected client permission';
  END IF;
END $$;
ROLLBACK;
