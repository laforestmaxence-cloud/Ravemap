-- Candidate for the disposable DATAtourisme integration database.
BEGIN;

DO $$
BEGIN
  IF current_database() <> 'ravemap_v588_datatourisme_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable DATAtourisme database';
  END IF;
END $$;

CREATE INDEX datatourisme_raw_v589_source_idx
  ON ravemap_quality_private.datatourisme_raw_v354 (poi_uri, source_updated DESC, id DESC);

CREATE FUNCTION ravemap_quality_private.datatourisme_current_v589(p_poi_uri text)
RETURNS SETOF ravemap_quality_private.datatourisme_raw_v354
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT observation.*
  FROM ravemap_quality_private.datatourisme_raw_v354 AS observation
  WHERE observation.poi_uri = p_poi_uri
  ORDER BY observation.source_updated DESC, observation.id DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION ravemap_quality_private.datatourisme_current_v589(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ravemap_quality_private.datatourisme_current_v589(text)
  TO service_role;

COMMIT;
