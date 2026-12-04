\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE public.ravemap_v273_feeds ADD COLUMN next_page integer DEFAULT 1,
  ADD COLUMN checked_at timestamptz,
  ADD COLUMN attribution text DEFAULT 'Fixture producer',
  ADD COLUMN license_url text DEFAULT 'https://example.invalid/license';
CREATE TABLE public.sync_settings(id integer PRIMARY KEY, enabled boolean);
INSERT INTO public.sync_settings VALUES (1, true);
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid
$$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role'
$$;
CREATE TABLE public.admins(user_id uuid PRIMARY KEY);
INSERT INTO public.admins VALUES ('ab000000-0000-0000-0000-000000000002');
CREATE SCHEMA ravemap_social_private;
\i /tmp/v32.1-admin-wrapper.sql
CREATE TABLE public.events(
  id uuid PRIMARY KEY, start_at timestamptz, publication_status text, visibility text, payload jsonb
);
-- The legacy terminal RPC is referenced by the repository but its definition is absent.
CREATE FUNCTION public.import_source_event(p jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  event_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.events VALUES(event_id, (p->>'start_at')::timestamptz, 'review', 'private', p);
  RETURN jsonb_build_object('status', 'imported', 'event_id', event_id);
END $$;
\i /tmp/v27.3-provider-import.sql
CREATE TABLE public.ravemap_v274_date_precision(event_id uuid, source_uri text, local_date date, precision text, PRIMARY KEY (event_id, source_uri, local_date));
ALTER TABLE public.ravemap_v274_date_precision ENABLE ROW LEVEL SECURITY;
\i /tmp/v27.5-periods.sql
-- Fault reached only by the 26th valid item in the multi-batch rollback scenario.
ALTER TABLE public.ravemap_v275_periods ADD CHECK (source_uri <> 'https://data.datatourisme.fr/1/ffff-0001');
\i /tmp/v27.6-occurrence-identity.sql
\i /tmp/v27.6-period-policies.sql
\i /tmp/v28.1-batched-import.sql
\i /tmp/datatourisme-finish-v590.sql
\i /tmp/datatourisme-page-v591.sql
\i /tmp/datatourisme-period-review-v593.sql
\i /tmp/datatourisme-admin-review-v595.sql

GRANT USAGE ON SCHEMA ravemap_quality_private TO service_role;
GRANT SELECT, UPDATE ON public.ravemap_v273_feeds TO service_role;
GRANT SELECT ON public.sync_settings TO service_role;
GRANT SELECT, INSERT ON public.events, public.ravemap_v274_date_precision TO service_role;
ALTER ROLE service_role BYPASSRLS;

CREATE FUNCTION public.item_v591(raw jsonb, first_day text) RETURNS jsonb
LANGUAGE sql AS $$
  SELECT jsonb_build_object(
    'observation', raw, 'start', first_day, 'end', (first_day::date + 1)::text,
    'updated', raw->>'Date_de_mise_a_jour', 'producer', raw->>'Createur_de_la_donnee',
    'event', jsonb_build_object('source_url', raw->>'URI_ID_du_POI',
      'title', raw->>'Nom_du_POI', 'city', btrim(split_part(raw->>'Code_postal_et_commune','#',2)), 'latitude', raw->'Latitude', 'longitude', raw->'Longitude')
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
  day_row jsonb := (public.fixture_v588('2026-05-01', 'single day')->0) ||
    jsonb_build_object('Periodes_regroupees', '2027-04-01<->2027-04-01');
  day_item jsonb := jsonb_set(public.item_v591(day_row, '2027-04-01'), '{end}', '"2027-04-01"');
  fault_row jsonb := jsonb_set(next_row, '{URI_ID_du_POI}', '"https://data.datatourisme.fr/1/ffff-0001"');
  good_batch jsonb;
  invalid_page jsonb;
  coordinates jsonb;
  bad_geo jsonb;
BEGIN
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'claim page 1'; END IF;
  FOREACH invalid_page IN ARRAY ARRAY[NULL::jsonb, 'null'::jsonb, '{}'::jsonb] LOOP
    BEGIN
      PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, invalid_page, '[]');
      RAISE EXCEPTION 'invalid provider page accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
  END LOOP;
  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 3, jsonb_build_array(fresh), '[]');
    RAISE EXCEPTION 'skipped page accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = fresh)
    OR NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 1 AND worker_token = worker) THEN
    RAISE EXCEPTION 'invalid page modified raw observations or the cursor';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme malformed pages and cursor jumps preserve the lease and observations';

  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh),
      jsonb_build_array(public.item_v591(fresh, '2027-06-01')));
    RAISE EXCEPTION 'expected mismatched period to fail';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh),
      jsonb_build_array(jsonb_set(first_item, '{event,city}', '"Other fixture city"')));
    RAISE EXCEPTION 'rewritten city accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = fresh)
    OR EXISTS (SELECT FROM public.ravemap_v275_periods WHERE title = 'fresh')
    OR NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 1 AND worker_token = worker) THEN
    RAISE EXCEPTION 'invalid city changed raw observations, periods or cursor';
  END IF;
  RAISE NOTICE 'PASS B02 mismatched city rolls back and preserves the page for retry';
  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh),
      jsonb_build_array(jsonb_set(jsonb_set(first_item, '{event,latitude}', '2'), '{event,longitude}', '48')));
    RAISE EXCEPTION 'swapped coordinates accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  FOR coordinates IN SELECT value FROM jsonb_array_elements(
    '[{"Latitude":"48"},{"Longitude":null},{"Latitude":91},{"Longitude":-181},{"Latitude":0,"Longitude":0}]'
  ) LOOP
    bad_geo := fresh || coordinates;
    BEGIN
      PERFORM public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(bad_geo),
        jsonb_build_array(public.item_v591(bad_geo, '2027-01-01')));
      RAISE EXCEPTION 'invalid geographic coordinates accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
    IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = bad_geo) THEN
      RAISE EXCEPTION 'invalid geographic observation left partial changes';
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_raw_v354 WHERE payload = fresh)
    OR EXISTS (SELECT FROM public.ravemap_v275_periods WHERE title = 'fresh')
    OR NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 1 AND worker_token = worker) THEN
    RAISE EXCEPTION 'invalid coordinates changed raw observations, periods or cursor';
  END IF;
  RAISE NOTICE 'PASS B02 coordinates bound to provider observation, no partial write';
  IF public.ravemap_datatourisme_page_v591(worker, 1, 2, jsonb_build_array(fresh, old),
    jsonb_build_array(first_item, public.item_v591(old, '2027-02-01'))) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'expected one accepted period';
  END IF;
  IF (SELECT count(*) FROM public.ravemap_v275_periods) <> 1
    OR NOT EXISTS (SELECT FROM public.ravemap_v275_periods WHERE title = 'fresh') THEN
    RAISE EXCEPTION 'older observation reached periods';
  END IF;
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'claim page 2'; END IF;

  SELECT jsonb_agg(next_item) INTO good_batch FROM generate_series(1, 25);
  BEGIN
    PERFORM public.ravemap_datatourisme_page_v591(worker, 2, 3, jsonb_build_array(next_row, fault_row),
      good_batch || jsonb_build_array(public.item_v591(fault_row, '2027-03-01')));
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
  RAISE NOTICE 'PASS B02 DATAtourisme atomic page: freshness, rollback across batches and retry';

  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 3 THEN RAISE EXCEPTION 'claim page 3'; END IF;
  IF public.ravemap_datatourisme_page_v591(worker, 3, 4, jsonb_build_array(day_row),
    jsonb_build_array(day_item)) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'single day did not reach import contract';
  END IF;
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 4 THEN RAISE EXCEPTION 'claim page 4'; END IF;
  IF public.ravemap_datatourisme_page_v591(worker, 4, 5, jsonb_build_array(day_row),
    jsonb_build_array(day_item)) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'single-day replay failed';
  END IF;
  IF (SELECT count(*) FROM public.events) <> 1 OR NOT EXISTS (
    SELECT FROM public.events e
    JOIN public.ravemap_v276_occurrences o ON o.event_id = e.id
    JOIN public.ravemap_v274_date_precision d ON d.event_id = e.id AND d.local_date = o.local_date
    WHERE o.local_date = '2027-04-01' AND e.start_at = '2027-04-01T00:00:00Z'::timestamptz
      AND e.payload->>'end_at' = '2027-04-01T23:59:59Z'
      AND e.payload->>'ticket_url' = day_row->>'URI_ID_du_POI'
      AND e.payload->>'description' LIKE '%Fixture producer%Etalab%'
  ) THEN
    RAISE EXCEPTION 'single-day identity or provenance did not survive replay';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme single-day occurrence identity and provenance with terminal import fixture';

  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 5 THEN RAISE EXCEPTION 'claim page 5'; END IF;
  IF public.ravemap_datatourisme_page_v591(worker, 5, 5, '[]', '[]') IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'empty valid replay refused';
  END IF;
  IF public.ravemap_v281_claim(worker) IS DISTINCT FROM 5 THEN RAISE EXCEPTION 'claim replayed page 5'; END IF;
  IF public.ravemap_datatourisme_page_v591(worker, 5, 1, '[]', '[]') IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'cursor reset refused';
  END IF;
  IF NOT EXISTS (SELECT FROM public.ravemap_v273_feeds WHERE next_page = 1 AND worker_token IS NULL) THEN
    RAISE EXCEPTION 'valid page did not reset the cursor';
  END IF;


  IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_period_review_v593(day_row->>'URI_ID_du_POI')) <> 2
    OR EXISTS (SELECT FROM ravemap_quality_private.datatourisme_period_review_v593('unknown'))
    OR EXISTS (
      SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(day_row->>'URI_ID_du_POI') AS flagged
      LEFT JOIN ravemap_quality_private.datatourisme_raw_v354 AS evidence
        ON evidence.id = flagged.observation_id AND evidence.payload = day_row
      WHERE evidence.id IS NULL OR flagged.source_uri IS DISTINCT FROM evidence.poi_uri
        OR flagged.producer IS DISTINCT FROM evidence.producer
        OR flagged.source_updated IS DISTINCT FROM evidence.source_updated
        OR flagged.reason IS DISTINCT FROM 'period_missing_from_newer_observation'
        OR flagged.last_seen >= flagged.source_updated
        OR flagged.publication_status IS DISTINCT FROM 'review'
        OR flagged.period_start NOT IN ('2027-01-01', '2027-03-01')
    )
    OR (SELECT count(*) FROM public.ravemap_v275_periods WHERE publication_status = 'review') <> 3 THEN
    RAISE EXCEPTION 'unexpected review candidates, provenance or write side effects';
  END IF;

  UPDATE public.ravemap_v275_periods
    SET publication_status = 'archived' WHERE period_start = '2027-01-01';
  IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_period_review_v593(day_row->>'URI_ID_du_POI')) <> 1 THEN
    RAISE EXCEPTION 'an archived period was sent back to review';
  END IF;
  UPDATE public.ravemap_v275_periods
    SET publication_status = 'review' WHERE period_start = '2027-01-01';
  RAISE NOTICE 'PASS B02 DATAtourisme review evidence includes exact raw observation and excludes archives';

  PERFORM public.ravemap_capture_datatourisme_v354(jsonb_build_array(
    day_row || jsonb_build_object('Date_de_mise_a_jour', '2026-06-01', 'Periodes_regroupees', '2027-02-31<->2027-03-01')
  ));
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(day_row->>'URI_ID_du_POI')) THEN
    RAISE EXCEPTION 'invalid provider period created a review candidate';
  END IF;
  PERFORM public.ravemap_capture_datatourisme_v354(jsonb_build_array(
    (day_row - 'Periodes_regroupees') || jsonb_build_object('Date_de_mise_a_jour', '2026-07-01')
  ));
  IF EXISTS (SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(day_row->>'URI_ID_du_POI')) THEN
    RAISE EXCEPTION 'missing period list created a review candidate';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme advisory period review ignores missing or invalid source lists';
END $$;
-- Exercise an independent POI through the page, then replay an accepted correction.
DO $$
DECLARE
  worker constant uuid := 'ab000000-0000-0000-0000-000000000003';
  uri constant text := 'https://data.datatourisme.fr/1/abcd-1000';
  baseline jsonb := (public.fixture_v588('2026-03-01','Geography fixture')->0) ||
    jsonb_build_object('URI_ID_du_POI',uri,'Periodes_regroupees','2027-01-01<->2027-01-02');
  corrected jsonb := baseline || '{"Date_de_mise_a_jour":"2026-03-02","Code_postal_et_commune":"#Elsewhere","Latitude":45,"Longitude":3}';
  evidence_id bigint;
BEGIN
  PERFORM public.ravemap_v281_claim(worker);
  PERFORM public.ravemap_datatourisme_page_v591(worker,1,1,jsonb_build_array(baseline),
    jsonb_build_array(public.item_v591(baseline,'2027-01-01')));
  IF EXISTS(SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(uri)) THEN
    RAISE EXCEPTION 'matching geography flagged';
  END IF;
  FOR pass IN 1..2 LOOP
    PERFORM public.ravemap_v281_claim(worker);
    PERFORM public.ravemap_datatourisme_page_v591(worker,1,1,jsonb_build_array(corrected),
      jsonb_build_array(public.item_v591(corrected,'2027-01-01')));
    IF pass=1 THEN SELECT id INTO STRICT evidence_id FROM ravemap_quality_private.datatourisme_current_v589(uri); END IF;
    IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_period_review_v593(uri)
      WHERE reason='period_location_differs_from_observation' AND observation_id=evidence_id) <> 1
      OR NOT EXISTS (SELECT FROM public.ravemap_v275_periods WHERE source_uri=uri
        AND city='Fixture' AND latitude=48 AND longitude=2 AND source_updated='2026-03-02') THEN
      RAISE EXCEPTION 'coordinate correction lost its evidence or overwrote the stored location';
    END IF;
  END LOOP;
  UPDATE public.ravemap_v275_periods SET producer='Other fixture' WHERE source_uri=uri;
  IF EXISTS(SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(uri)) THEN
    RAISE EXCEPTION 'foreign producer flagged for geographic correction';
  END IF;
  UPDATE public.ravemap_v275_periods SET producer='Fixture producer',city='Elsewhere',latitude=45,longitude=3 WHERE source_uri=uri;
  IF EXISTS(SELECT FROM ravemap_quality_private.datatourisme_period_review_v593(uri)) THEN
    RAISE EXCEPTION 'resolved geographic difference still flagged';
  END IF;
  RAISE NOTICE 'PASS B02 stable geographic review on corrected page replay; other producers and stored location preserved';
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
    OR has_function_privilege('authenticated', 'public.ravemap_datatourisme_page_v591(uuid,integer,integer,jsonb,jsonb)', 'EXECUTE')
    OR has_function_privilege('anon', 'ravemap_quality_private.datatourisme_period_review_v593(text)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'ravemap_quality_private.datatourisme_period_review_v593(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'unexpected client permission';
  END IF;
END $$;
-- Give the administrator a current valid comparison after the invalid-list cases.
SELECT public.ravemap_capture_datatourisme_v354(jsonb_build_array(
  (public.fixture_v588('2026-08-01', 'administrator review')->0)
    || jsonb_build_object('Periodes_regroupees', '2027-04-01<->2027-04-01')
));
SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM public.ravemap_datatourisme_admin_review_v595('unknown');
    RAISE EXCEPTION 'anonymous review accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"role":"authenticated"}', true);
DO $$
DECLARE
  uri constant text := 'https://data.datatourisme.fr/1/abcd-1234';
  candidate record;
BEGIN
  BEGIN
    PERFORM public.ravemap_datatourisme_admin_review_v595(uri);
    RAISE EXCEPTION 'missing identity accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","sub":"ab000000-0000-0000-0000-000000000003"}', true);
  BEGIN
    PERFORM public.ravemap_datatourisme_admin_review_v595(uri);
    RAISE EXCEPTION 'ordinary account accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM ravemap_datatourisme_review.periods(uri);
    RAISE EXCEPTION 'direct private invocation accepted for ordinary account';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","sub":"ab000000-0000-0000-0000-000000000002"}', true);
  SELECT * INTO STRICT candidate FROM public.ravemap_datatourisme_admin_review_v595(uri)
    WHERE period_start = '2027-03-01';
  IF candidate.source_updated IS DISTINCT FROM DATE '2026-08-01'
    OR candidate.producer IS DISTINCT FROM 'Fixture producer'
    OR candidate.observation_id !~ '^[0-9]+$'
    OR EXISTS (SELECT FROM public.ravemap_datatourisme_admin_review_v595('unknown')) THEN
    RAISE EXCEPTION 'unexpected review result: %', candidate;
  END IF;
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","sub":"ab000000-0000-0000-0000-000000000003"}', true);
  BEGIN
    PERFORM public.ravemap_datatourisme_admin_review_v595(uri);
    RAISE EXCEPTION 'ordinary account accepted after administrator lookup';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
DELETE FROM public.admins WHERE user_id = 'ab000000-0000-0000-0000-000000000002';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"role":"authenticated","sub":"ab000000-0000-0000-0000-000000000002"}', true);
DO $$
BEGIN
  BEGIN
    PERFORM public.ravemap_datatourisme_admin_review_v595('https://data.datatourisme.fr/1/abcd-1234');
    RAISE EXCEPTION 'revoked administrator accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RAISE NOTICE 'PASS B02 DATAtourisme administrator review preserves provenance and checks current rights';
END $$;
RESET ROLE;
\if :{?postgrest_fixture}
  INSERT INTO public.admins VALUES ('ab000000-0000-0000-0000-000000000002');
  CREATE ROLE ravemap_test_authenticator NOINHERIT LOGIN;
  GRANT anon, authenticated TO ravemap_test_authenticator;
  COMMIT;
\else
  ROLLBACK;
\endif
