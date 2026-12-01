#!/usr/bin/env bash
# A08: restore the synthetic DATAtourisme history in the same disposable cluster.
set -euo pipefail

container="$1"
[[ "$container" == ravemap-geo-test ]] || exit 2
source_db=ravemap_v588_datatourisme_test
restored_db=ravemap_datatourisme_restore_test
dump=/tmp/ravemap-datatourisme-restore.dump
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

docker exec "$container" pg_dump -U postgres --format=custom --file="$dump" "$source_db"
docker exec "$container" createdb -U postgres "$restored_db"
docker exec "$container" pg_restore -U postgres --exit-on-error --dbname="$restored_db" "$dump"

for database in "$source_db" "$restored_db"; do
  docker exec -i "$container" psql -X -U postgres -d "$database" -v ON_ERROR_STOP=1 -Atq > "$scratch/$database" <<'SQL'
SELECT to_jsonb(o) FROM ravemap_quality_private.datatourisme_raw_v354 o ORDER BY id;
SELECT to_jsonb(h) FROM ravemap_quality_private.datatourisme_changes_v355 h ORDER BY observation_id;
SELECT to_jsonb(c) FROM ravemap_quality_private.datatourisme_current_v589('https://data.datatourisme.fr/1/abcd-1234') c;
SQL
done
cmp "$scratch/$source_db" "$scratch/$restored_db"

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
  IF (SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354) <> 4
    OR (SELECT count(*) FROM ravemap_quality_private.datatourisme_changes_v355) <> 3
    OR (SELECT payload->>'Nom_du_POI'
      FROM ravemap_quality_private.datatourisme_current_v589('https://data.datatourisme.fr/1/abcd-1234'))
      IS DISTINCT FROM 'after restore' THEN
    RAISE EXCEPTION 'DATAtourisme history or current observation failed after restore';
  END IF;
END $$;
SQL

echo 'PASS A08 synthetic DATAtourisme dump restored with exact data, permissions, replay and capture'
