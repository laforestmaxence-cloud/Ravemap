#!/usr/bin/env bash
# A08: restore the synthetic DATAtourisme history in the same disposable cluster.
set -euo pipefail

container="$1"
[[ "$container" == ravemap-geo-test ]] || exit 2
fixture_db=ravemap_v588_datatourisme_test
source_db=ravemap_datatourisme_backup_test
restored_db=ravemap_datatourisme_restore_test
dump=/tmp/ravemap-datatourisme-restore.dump
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# Enrich a disposable copy so the original database remains usable by later API tests.
docker exec "$container" createdb -U postgres -T "$fixture_db" "$source_db"
docker exec -i "$container" psql -X -U postgres -d "$source_db" -v ON_ERROR_STOP=1 -Atq <<'SQL'
CREATE FUNCTION public.fixture_restore_page() RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_agg(jsonb_build_object(
    'URI_ID_du_POI', 'https://data.datatourisme.fr/2/' || suffix,
    'Createur_de_la_donnee', producer, 'Date_de_mise_a_jour', '2026-01-08',
    'Nom_du_POI', title, 'Détail', jsonb_build_object('langue','fr','notes',jsonb_build_array('été',null))
  ) ORDER BY suffix)
  FROM (VALUES ('aa01', 'Fixture nord', 'Fête'), ('bb02', 'Fixture sud', 'Marché')) v(suffix,producer,title)
$$;
-- Minimum fixture grants for the SECURITY INVOKER raw-capture function.
GRANT USAGE ON SCHEMA ravemap_quality_private TO service_role;
GRANT SELECT ON public.ravemap_v273_feeds TO service_role;
CREATE POLICY fixture_service_raw ON ravemap_quality_private.datatourisme_raw_v354
  TO service_role USING (true) WITH CHECK (true);
CREATE POLICY fixture_service_changes ON ravemap_quality_private.datatourisme_changes_v355
  TO service_role USING (true) WITH CHECK (true);
SET ROLE service_role;
DO $$
BEGIN
  IF public.ravemap_capture_datatourisme_v354(public.fixture_restore_page()) IS DISTINCT FROM 2 THEN
    RAISE EXCEPTION 'Expected two new synthetic observations';
  END IF;
END $$;
SQL
docker exec "$container" pg_dump -U postgres --format=custom --file="$dump" "$source_db"
docker exec "$container" createdb -U postgres "$restored_db"
docker exec "$container" pg_restore -U postgres --exit-on-error --dbname="$restored_db" "$dump"

snapshot(){
  local database=$1 output=$2
  docker exec -i "$container" psql -X -U postgres -d "$database" -v ON_ERROR_STOP=1 -Atq > "$output" <<'SQL'
SELECT to_jsonb(o) FROM ravemap_quality_private.datatourisme_raw_v354 o ORDER BY id;
SELECT to_jsonb(h) FROM ravemap_quality_private.datatourisme_changes_v355 h ORDER BY observation_id;
SELECT to_jsonb(c) FROM ravemap_quality_private.datatourisme_current_v589('https://data.datatourisme.fr/1/abcd-1234') c;
SQL
}
for database in "$source_db" "$restored_db"; do snapshot "$database" "$scratch/$database"; done
cmp "$scratch/$source_db" "$scratch/$restored_db"

# The exact raw capture entry point must accept an unchanged page without touching history.
docker exec -i "$container" psql -X -U postgres -d "$restored_db" -v ON_ERROR_STOP=1 -Atq <<'SQL'
SET ROLE service_role;
DO $$
DECLARE
  observations jsonb := public.fixture_restore_page();
  matches integer;
  reordered jsonb;
BEGIN
  SELECT count(*) INTO matches
  FROM jsonb_array_elements(observations) expected(payload)
  JOIN ravemap_quality_private.datatourisme_raw_v354 raw ON raw.payload = expected.payload
    AND raw.poi_uri = expected.payload->>'URI_ID_du_POI'
    AND raw.producer = expected.payload->>'Createur_de_la_donnee'
    AND raw.source_updated = (expected.payload->>'Date_de_mise_a_jour')::date
    AND raw.fingerprint = md5(expected.payload::text)
    AND raw.observed_at IS NOT NULL AND raw.license = 'etalab-2.0';
  IF matches <> 2 THEN RAISE EXCEPTION 'Restored page provenance mismatch'; END IF;
  SELECT jsonb_agg(payload ORDER BY position DESC) INTO reordered
    FROM jsonb_array_elements(observations) WITH ORDINALITY AS items(payload,position);
  IF public.ravemap_capture_datatourisme_v354(observations) IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Identical restored page inserted raw observations';
  END IF;
  IF public.ravemap_capture_datatourisme_v354(reordered) IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Reordered restored page inserted raw observations';
  END IF;
END $$;
SQL
snapshot "$restored_db" "$scratch/replayed"
cmp "$scratch/$source_db" "$scratch/replayed"

docker exec -i "$container" psql -X -U postgres -d "$restored_db" -v ON_ERROR_STOP=1 -Atq <<'SQL'
DO $$
BEGIN
  IF has_table_privilege('authenticated', 'ravemap_quality_private.datatourisme_raw_v354', 'SELECT')
    OR has_table_privilege('anon', 'ravemap_quality_private.datatourisme_changes_v355', 'SELECT')
    OR has_function_privilege('authenticated', 'ravemap_quality_private.datatourisme_current_v589(text)', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.ravemap_capture_datatourisme_v354(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'DATAtourisme permission mismatch after restore';
  END IF;
  IF public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-04','concurrent')) <> 0
    OR public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-09','after restore')) <> 1 THEN
    RAISE EXCEPTION 'DATAtourisme capture could not resume after restore';
  END IF;
  IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354) <> 6
    OR (SELECT count(*) FROM ravemap_quality_private.datatourisme_changes_v355) <> 3
    OR (SELECT payload->>'Nom_du_POI'
      FROM ravemap_quality_private.datatourisme_current_v589('https://data.datatourisme.fr/1/abcd-1234'))
      IS DISTINCT FROM 'after restore' THEN
    RAISE EXCEPTION 'DATAtourisme history or current observation failed after restore';
  END IF;
END $$;
SQL

echo 'PASS A08 synthetic DATAtourisme dump restored with exact provenance, unchanged multi-POI page replay, permissions and resumed capture'
