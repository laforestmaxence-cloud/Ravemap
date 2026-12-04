#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# No ports, no external database, no application credentials.
name="b05-v701-${RANDOM}-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine >/dev/null
ready=0
for i in $(seq 1 40); do if docker exec "$name" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then ready=1; break; fi; sleep 1; done
if [ "$ready" != 1 ]; then docker logs "$name"; exit 1; fi
docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres < design-system/catalog-registry-v701.sql
docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres < design-system/catalog-registry-v701.test.sql
# Two independent sessions compete to ingest the same verified proof.
docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres <<'SQL'
INSERT INTO b05_stage.sources VALUES ('parallel','https://parallel.invalid/');
INSERT INTO b05_stage.proofs VALUES ('race','parallel','a','2026-01-01','2026-01-02','scheduled','Race','2027-01-01','2027-01-02','venue','59','https://parallel.invalid/a');
SQL
out=$(mktemp -d)
trap 'rm -rf "$out"; docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker exec "$name" psql -XAt -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres -c "SELECT b05_stage.observe('race')" > "$out/a" & a=$!
docker exec "$name" psql -XAt -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres -c "SELECT b05_stage.observe('race')" > "$out/b" & b=$!
wait "$a"; wait "$b"
test "$(sort "$out/a" "$out/b" | tr '\n' ' ')" = 'f t '
test "$(docker exec "$name" psql -XAt -h 127.0.0.1 -U postgres -c 'SELECT count(*) FROM b05_stage.history')" = 1
printf '%s\n' 'B05 V701 concurrent replay PASS'
bash design-system/catalog-registry-v702.integration.sh "$name"
