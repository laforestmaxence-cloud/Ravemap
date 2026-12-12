#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
name="v817-$RANDOM-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --network none -v "$PWD:/repo:ro" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine >/dev/null
ready=0
for i in $(seq 1 40); do if docker exec "$name" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then ready=1; break; fi; sleep 1; done
test "$ready" = 1
db=ravemap_v817_contract_test
restore=ravemap_v817_restore_test
docker exec "$name" createdb -U postgres "$db"
run(){ docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" "$@"; }
run -f /repo/design-system/transverse-content-v817.setup.sql
# Execute the actual historical queue table/trigger definitions, not the unrelated publishing function.
sed '/^CREATE OR REPLACE FUNCTION ravemap_quality_private.publish_transverse_occurrences_v404()/,$d' sql/ravemap_v420_persistent_publish_queue.sql | run
sed '/^CREATE OR REPLACE FUNCTION ravemap_quality_private.publish_transverse_occurrences_v404()/,$d' sql/ravemap_v424_reversible_queue_quarantine.sql | run
run -f /repo/design-system/transverse-content-v817.sql
run -f /repo/design-system/transverse-content-v817.adapters.sql
run -f /repo/design-system/transverse-content-v817.test.sql
# Concurrent same immutable content must create one row, preserving two independent references.
run -Atc "SELECT ravemap_content_v817.put_review('201','{\"concurrent\":true}',now(),false)" & a=$!
run -Atc "SELECT ravemap_content_v817.put_review('202','{\"concurrent\":true}',now(),false)" & b=$!
wait "$a"; wait "$b"
test "$(run -Atc "SELECT count(DISTINCT hash)||':'||count(*) FROM ravemap_content_v817.review_links WHERE uid IN('201','202')")" = '1:2'
docker exec "$name" pg_dump -U postgres -d "$db" -Fc -n ravemap_content_v817 -f /tmp/v817.dump
docker exec "$name" createdb -U postgres "$restore"
docker exec "$name" pg_restore -U postgres -d "$restore" --exit-on-error /tmp/v817.dump
# Independent restored database: compare every projected row, metadata and immutable payload, not just counts.
query="SELECT encode(sha256(convert_to(coalesce(string_agg(line,E'\\n' ORDER BY line),''),'UTF8')),'hex') FROM (SELECT 'raw:'||row_to_json(r)::text line FROM ravemap_content_v817.transverse_raw_v400 r UNION ALL SELECT 'review:'||row_to_json(r)::text FROM ravemap_content_v817.transverse_review_v402 r UNION ALL SELECT 'payload:'||row_to_json(p)::text FROM ravemap_content_v817.payloads p UNION ALL SELECT 'history:'||row_to_json(h)::text FROM ravemap_content_v817.version_links h) x"
before=$(run -Atc "$query")
after=$(docker exec "$name" psql -XAt -v ON_ERROR_STOP=1 -U postgres -d "$restore" -c "$query")
test -n "$before"; test "$before" = "$after"
printf '%s\n' "V817 independent pg_dump/pg_restore parity PASS $before"
