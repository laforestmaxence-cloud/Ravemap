#!/usr/bin/env bash
# Synthetic receipts and disposable PostgreSQL only. No network, ports or image pull.
set -euo pipefail
candidate="$(dirname "$0")/private-quota.sql"
scratch=$(mktemp -d)
container=
cleanup() {
  if [[ -n "$container" ]]; then docker rm -fv "$container" >/dev/null 2>&1 || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
container=$(docker run --pull=never --network none --rm -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
for _ in {1..100}; do
  if docker exec "$container" psql -h 127.0.0.1 -U postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then break; fi
  sleep 0.1
done
db=ravemap_private_quota_test
docker exec "$container" createdb -U postgres "$db"
sql=(psql -X -v ON_ERROR_STOP=1 -Atq -U postgres -d "$db")
query() { docker exec "$container" "${sql[@]}" -c "$1"; }
docker exec -i "$container" "${sql[@]}" <"$candidate"
a=00000000-0000-0000-0000-000000000001
b=00000000-0000-0000-0000-000000000002
first=00000000-0000-0000-0000-000000000010
second=00000000-0000-0000-0000-000000000020
q=ravemap_private_quota
query "INSERT INTO $q.accounts(account_id,byte_limit) VALUES('$a',100),('$b',100)"
reserve() { echo "SELECT $q.reserve('$1','$2',$3)"; }
release() { echo "SELECT $q.release('$1','$2')"; }
used() { query "SELECT used_bytes FROM $q.accounts WHERE account_id='$1'"; }
wait_for() {
  local name=$1 condition=$2
  for _ in {1..80}; do
    if [[ $(query "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='$name' AND $condition)") == t ]]; then return; fi
    sleep 0.05
  done
  echo "PostgreSQL session state missing: $name" >&2
  return 1
}
# A holds a reservation open. B's competing request must actually wait on the DB lock.
mkfifo "$scratch/owner"
exec {writer}<>"$scratch/owner"
docker exec -i -e PGAPPNAME=quota_first "$container" "${sql[@]}" <"$scratch/owner" >"$scratch/first" &
owner_pid=$!
printf '%s\n' "BEGIN; SET LOCAL idle_in_transaction_session_timeout='60s';" \
  "$(reserve "$a" "$first" 70);" 'SELECT 1 AS quota_ready;' >&"$writer"
wait_for quota_first "state='idle in transaction' AND query='SELECT 1 AS quota_ready;'"
docker exec -e PGAPPNAME=quota_second "$container" "${sql[@]}" -c "$(reserve "$a" "$second" 40)" >"$scratch/second" &
peer_pid=$!
wait_for quota_second "wait_event_type='Lock'"
[[ $(used "$a") == 0 ]]
[[ $(query "$(reserve "$b" "$first" 100)") == reserved ]]
printf '%s\n' 'COMMIT;' '\q' >&"$writer"
exec {writer}>&-
wait "$owner_pid"
wait "$peer_pid"
grep -Fxq reserved "$scratch/first"
grep -Fxq quota_exceeded "$scratch/second"
[[ $(used "$a") == 70 ]]
[[ $(query "$(reserve "$a" "$first" 70)") == already_reserved ]]
[[ $(query "$(reserve "$a" "$first" 69)") == size_conflict ]]
[[ $(query "$(reserve "$a" "$second" 9223372036854775807)") == quota_exceeded ]]
# A fixture for the trusted writer's deletion acknowledgement; this table models stored bytes locally.
query "CREATE TABLE fixture_file(object_id uuid PRIMARY KEY, content bytea NOT NULL);
       INSERT INTO fixture_file VALUES('$first',decode(repeat('00',70),'hex'));"
query "BEGIN; DELETE FROM fixture_file WHERE object_id='$first'; $(release "$a" "$first"); ROLLBACK;" >/dev/null
[[ $(used "$a") == 70 && $(query 'SELECT count(*) FROM fixture_file') == 1 ]]
query "BEGIN; DELETE FROM fixture_file WHERE object_id='$first'; $(release "$a" "$first"); COMMIT;" >/dev/null
[[ $(query 'SELECT count(*) FROM fixture_file') == 0 && $(used "$a") == 0 ]]
[[ $(query "$(release "$a" "$first")") == no_active_receipt ]]
[[ $(query "$(reserve "$a" "$first" 70)") == released ]]
[[ $(query "$(reserve "$a" "$second" 100)") == reserved ]]
[[ $(used "$a") == 100 && $(used "$b") == 100 ]]
query 'CREATE ROLE fixture_client'
[[ $(query "SELECT has_schema_privilege('fixture_client','$q','USAGE') OR
  has_function_privilege('fixture_client','$q.release(uuid,uuid)','EXECUTE') OR
  has_function_privilege('fixture_client','$q.reserve(uuid,uuid,bigint)','EXECUTE')") == f ]]
echo 'PASS private quota: observed competing lock, isolated accounts, bounded totals, exact retry, rollback, delete and release, stale retry, private functions.'
