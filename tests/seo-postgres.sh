#!/usr/bin/env bash
# The only database this script can open is the private container it creates.
set -euo pipefail
tmp_dir=$(mktemp -d)
container_id=''
cleanup() {
  if [[ -n "$container_id" ]]; then docker rm -fv "$container_id" >/dev/null; fi
  rm -rf "$tmp_dir"
}
trap cleanup EXIT
container_id=$(docker run --pull=never -d --network none \
  -e POSTGRES_PASSWORD=fixture_only -e POSTGRES_DB=seo_fixture postgres:17-alpine)
for _ in {1..60}; do
  if docker exec "$container_id" pg_isready -h 127.0.0.1 -U postgres -d seo_fixture >/dev/null; then break; fi
  sleep 1
done
fixture_psql() {
  docker exec -i "$container_id" psql -X -U postgres -d seo_fixture -qAt -v ON_ERROR_STOP=1 "$@"
}
fixture_psql < design-system/seo-export-fixture.sql
fixture_psql < design-system/seo-export-offline.sql > "$tmp_dir/raw.txt"
python3 - "$tmp_dir/raw.txt" <<'PY'
import sys
from pathlib import Path
rows = Path(sys.argv[1]).read_text().splitlines()
assert len(rows) == 3 and not any('SECRET' in row for row in rows)
assert sum('PUBLIC_OK' in row for row in rows) == 1
assert sum('STALE_OK' in row for row in rows) == 1
assert sum('|2B096|matched|' in row for row in rows) == 1
PY
fixture_psql < design-system/seo-export-jsonl.sql > "$tmp_dir/catalogue.jsonl"
# The stale public row remains in the first export. A later complete snapshot
# follows its withdrawal. Mutate only this disposable synthetic fixture.
fixture_psql -c "UPDATE public.events SET publication_status = 'draft' WHERE title = 'STALE_OK'"
fixture_psql < design-system/seo-export-jsonl.sql > "$tmp_dir/after-withdrawal.jsonl"
node tests/seo-export-ci.mjs "$tmp_dir/catalogue.jsonl" "$tmp_dir/after-withdrawal.jsonl"
