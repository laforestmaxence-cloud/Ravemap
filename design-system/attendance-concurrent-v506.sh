#!/usr/bin/env bash
set -euo pipefail
container="${1:?disposable postgres container required}"
[[ "$container" == ravemap-geo-test ]] || exit 2
psqlc(){ docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U postgres "$@"; }
psqlc -c 'CREATE SCHEMA attendance_concurrent_v506; CREATE TABLE attendance_concurrent_v506.receipts(account_id text NOT NULL,event_id text NOT NULL,nonce text NOT NULL UNIQUE, PRIMARY KEY(account_id,event_id));'
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"; psqlc -c "DROP SCHEMA attendance_concurrent_v506 CASCADE" >/dev/null' EXIT
race(){
 local first="$1" second="$2"
 psqlc -Atqc "BEGIN; INSERT INTO attendance_concurrent_v506.receipts VALUES ($first) ON CONFLICT DO NOTHING RETURNING nonce; SELECT pg_sleep(0.5); COMMIT;" >"$tmp/a" &
 local a=$!
 psqlc -Atqc "INSERT INTO attendance_concurrent_v506.receipts VALUES ($second) ON CONFLICT DO NOTHING RETURNING nonce;" >"$tmp/b" &
 local b=$!
 wait "$a"; wait "$b"
}
race "'alice','event1','nonce1'" "'alice','event1','nonce2'"
[[ "$(psqlc -Atqc 'SELECT count(*) FROM attendance_concurrent_v506.receipts')" == 1 ]]
race "'bob','event2','nonce3'" "'carol','event3','nonce3'"
[[ "$(psqlc -Atqc 'SELECT count(*) FROM attendance_concurrent_v506.receipts')" == 2 ]]
echo 'PASS concurrent attendance uniqueness (two independent PostgreSQL connections)'
