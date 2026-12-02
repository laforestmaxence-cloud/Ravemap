-- Candidate for PostgreSQL integration tests with synthetic provider pages.
DO $install$
BEGIN
  IF current_database() <> 'ravemap_v588_datatourisme_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable DATAtourisme database';
  END IF;

  CREATE FUNCTION public.ravemap_datatourisme_page_v591(
    p_token uuid, p_page integer, p_next integer, p_rows jsonb, p_items jsonb
  ) RETURNS integer
  LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
  AS $$
  DECLARE
    deadline timestamptz;
    item jsonb;
    observation jsonb;
    selected jsonb := '[]'::jsonb;
    batch jsonb;
    results jsonb;
    written integer := 0;
  BEGIN
    IF current_user <> 'service_role' THEN
      RAISE EXCEPTION 'Service only' USING ERRCODE = '42501';
    END IF;
    -- V362 retries the current page, advances one page or resets to page 1.
    IF p_page IS NULL OR p_page < 1 OR p_next IS NULL
      OR p_next NOT IN (1, p_page, p_page::bigint + 1)
      OR jsonb_typeof(p_rows) IS DISTINCT FROM 'array'
      OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Invalid DATAtourisme page' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_items) > 500 OR octet_length(p_items::text) > 5000000 THEN
      RAISE EXCEPTION 'DATAtourisme item batch too large' USING ERRCODE = '22023';
    END IF;

    SELECT worker_until INTO deadline FROM public.ravemap_v273_feeds
      WHERE id = 'datatourisme-public' AND enabled AND license = 'etalab-2.0'
        AND worker_token = p_token AND next_page = p_page
      FOR UPDATE;
    IF deadline IS NULL OR deadline <= clock_timestamp()
      OR NOT EXISTS (SELECT FROM public.sync_settings WHERE id = 1 AND enabled) THEN
      RAISE EXCEPTION 'DATAtourisme lease unavailable';
    END IF;

    PERFORM public.ravemap_capture_datatourisme_v354(p_rows);
    FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
      observation := item->'observation';
      IF observation IS NULL OR jsonb_typeof(observation) <> 'object'
        OR NOT EXISTS (SELECT FROM jsonb_array_elements(p_rows) AS source(row)
          WHERE source.row = observation)
        OR item#>>'{event,source_url}' IS DISTINCT FROM observation->>'URI_ID_du_POI'
        OR item->>'updated' IS DISTINCT FROM observation->>'Date_de_mise_a_jour'
        OR item->>'producer' IS DISTINCT FROM btrim(observation->>'Createur_de_la_donnee')
        OR item#>>'{event,title}' IS DISTINCT FROM btrim(observation->>'Nom_du_POI')
        -- Match the versioned importer: city is the trimmed second component, never the postal code.
        OR nullif(btrim(split_part(observation->>'Code_postal_et_commune', '#', 2)), '') IS NULL
        OR item#>>'{event,city}' IS DISTINCT FROM btrim(split_part(observation->>'Code_postal_et_commune', '#', 2))
        OR jsonb_typeof(observation->'Latitude') IS DISTINCT FROM 'number'
        OR jsonb_typeof(observation->'Longitude') IS DISTINCT FROM 'number'
        OR item#>'{event,latitude}' IS DISTINCT FROM observation->'Latitude'
        OR item#>'{event,longitude}' IS DISTINCT FROM observation->'Longitude'
        OR observation->'Latitude' NOT BETWEEN '-90'::jsonb AND '90'::jsonb
        OR observation->'Longitude' NOT BETWEEN '-180'::jsonb AND '180'::jsonb
        OR (observation->'Latitude' = '0'::jsonb AND observation->'Longitude' = '0'::jsonb)
        OR coalesce(
          ((item->>'start') || '<->' || (item->>'end')) = ANY(
            string_to_array(observation->>'Periodes_regroupees', '|')
          ), false
        ) IS NOT TRUE THEN
        RAISE EXCEPTION 'Period does not match the page observation' USING ERRCODE = '22023';
      END IF;
      IF EXISTS (
        SELECT FROM ravemap_quality_private.datatourisme_current_v589(item#>>'{event,source_url}') AS current
          WHERE current.payload = observation
      ) THEN
        selected := selected || jsonb_build_array(item - 'observation');
      END IF;
    END LOOP;

    FOR batch IN
      SELECT jsonb_agg(value ORDER BY position)
        FROM jsonb_array_elements(selected) WITH ORDINALITY AS items(value, position)
        GROUP BY (position - 1) / 25
        ORDER BY (position - 1) / 25
    LOOP
      results := public.ravemap_v281_batch(p_token, batch);
      IF jsonb_array_length(results) IS DISTINCT FROM jsonb_array_length(batch) OR EXISTS (
        SELECT FROM jsonb_array_elements(results) AS result
        WHERE coalesce(result->>'status', '') NOT IN ('period_saved', 'imported', 'duplicate')
      ) THEN
        RAISE EXCEPTION 'DATAtourisme batch failed';
      END IF;
      written := written + jsonb_array_length(batch);
    END LOOP;

    IF public.ravemap_datatourisme_finish_v590(p_token, p_page, p_next, true) IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'DATAtourisme finalization failed';
    END IF;
    RETURN written;
  END $$;

  REVOKE ALL ON FUNCTION public.ravemap_datatourisme_page_v591(uuid, integer, integer, jsonb, jsonb)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.ravemap_datatourisme_page_v591(uuid, integer, integer, jsonb, jsonb)
    TO service_role;
END $install$;
