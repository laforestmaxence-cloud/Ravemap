#!/usr/bin/env bash
# Execute versioned historical classifier function bodies with synthetic prerequisites only.
set -euo pipefail
cd "$(dirname "$0")/.."
container=$(docker run --pull=never --network none --rm -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
trap 'docker rm -fv "$container" >/dev/null 2>&1 || true' EXIT
for _ in {1..100}; do
  if docker exec "$container" psql -h 127.0.0.1 -U postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then break; fi
  sleep 0.1
done
db=ravemap_classification_history_test
docker exec "$container" createdb -U postgres "$db"
for source in supabase/patches/v34.0-explore-attributes.sql supabase/patches/v34.2-attribute-provenance.sql; do
  docker cp "$source" "$container:/tmp/"
done
# Skip installation of historical cron and mutation procedures. Execute the full selected functions unchanged.
sed -n '/^create or replace function public.ravemap_v250_context(/,/^end \$\$;/p' \
 supabase/patches/v25.0-contextual-classifier.sql | docker exec -i "$container" sh -c 'cat >/tmp/context.sql'
sed -n '/^create or replace function ravemap_quality_private.classify_transverse_v405()/,/end \$\$;/p' \
 sql/ravemap_v405_transverse_classification.sql | docker exec -i "$container" sh -c 'cat >/tmp/transverse.sql'
docker exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" <design-system/classification-history.test.sql
