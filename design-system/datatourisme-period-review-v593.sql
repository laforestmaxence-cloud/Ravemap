-- Advisory comparison for the disposable DATAtourisme integration database.
DO $install$
BEGIN
  IF current_database() <> 'ravemap_v588_datatourisme_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable DATAtourisme database';
  END IF;

  CREATE FUNCTION ravemap_quality_private.datatourisme_period_review_v593(p_uri text)
  RETURNS TABLE(period_start date, period_end date, last_seen date, source_updated date)
  LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
  AS $$
    SELECT period.period_start, period.period_end, period.source_updated, observation.source_updated
    FROM ravemap_quality_private.datatourisme_current_v589(p_uri) AS observation
    CROSS JOIN LATERAL (
      SELECT string_to_array(observation.payload->>'Periodes_regroupees', '|') AS listed
    ) AS source
    JOIN public.ravemap_v275_periods AS period ON period.source_uri = observation.poi_uri
    WHERE period.source_updated < observation.source_updated
      AND period.publication_status IN ('review', 'published')
      AND cardinality(source.listed) > 0
      AND NOT EXISTS (
        SELECT FROM unnest(source.listed) AS entry(value)
        WHERE entry.value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}<->[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          OR NOT pg_input_is_valid(split_part(entry.value, '<->', 1), 'date')
          OR NOT pg_input_is_valid(split_part(entry.value, '<->', 2), 'date')
          OR split_part(entry.value, '<->', 2) < split_part(entry.value, '<->', 1) COLLATE "C"
      )
      AND NOT (
        (to_char(period.period_start, 'YYYY-MM-DD') || '<->' || to_char(period.period_end, 'YYYY-MM-DD'))
        = ANY(source.listed)
      )
    ORDER BY period.period_start, period.period_end;
  $$;

  REVOKE ALL ON FUNCTION ravemap_quality_private.datatourisme_period_review_v593(text)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION ravemap_quality_private.datatourisme_period_review_v593(text)
    TO service_role;
END $install$;
