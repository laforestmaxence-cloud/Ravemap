#!/usr/bin/env bash
# Called by private-write.integration.sh --restore after its authenticated fixture checks.
# Variables and writer helpers come from that runner; isolate target cleanup in a subshell.
(
set -euo pipefail
source_container=$container
public_key=$(cat "$scratch/verification-key")
# Only the disposable cluster is backed up. Roles are cluster-level, the image rows and ACLs database-level.
docker exec "$source_container" pg_dumpall -U postgres --roles-only --no-role-passwords >"$scratch/roles.sql"
docker exec "$source_container" pg_dump -U postgres -d "$db" -Fc -n "$q" -n "$w" >"$scratch/private.dump"
snapshot(){
  local instance=$1
  docker exec "$instance" "${sql[@]}" -c "SELECT account_id,byte_limit,used_bytes FROM $q.accounts ORDER BY account_id;
    SELECT account_id,object_id,bytes,released FROM $q.receipts ORDER BY account_id,object_id;
    SELECT account_id,object_id,encode(jpeg,'hex') FROM $w.images ORDER BY account_id,object_id;"
}
snapshot "$source_container" >"$scratch/before"
# The source is this runner's disposable container. Release its image copy only
# after all three reads succeed, before starting the independent target cluster.
docker rm -fv "$source_container" >/dev/null
restore_admin=ravemap_restore_fixture_admin
target=$(docker run --pull=never --rm -d --network none --tmpfs /var/lib/postgresql/data:rw,size=128m \
  --label org.ravemap.private-write=synthetic --label "org.ravemap.private-write-key=$public_key" \
  -e "POSTGRES_USER=$restore_admin" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
trap 'docker rm -fv "$target" >/dev/null 2>&1 || true' EXIT
for _ in {1..100}; do
  if docker exec "$target" psql -h 127.0.0.1 -U "$restore_admin" -d postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then break; fi
  sleep 0.1
done
docker exec -i "$target" psql -Xq -v ON_ERROR_STOP=1 -U "$restore_admin" -d postgres <"$scratch/roles.sql"
docker exec "$target" createdb -U "$restore_admin" --owner postgres "$db"
restore=(pg_restore -U "$restore_admin" -d "$db" --exit-on-error --single-transaction)
# Loss of archive data must leave the fresh target empty and safe to retry.
python3 - "$scratch/private.dump" "$scratch/incomplete.dump" <<'PY'
from pathlib import Path
import sys
archive = Path(sys.argv[1]).read_bytes()
Path(sys.argv[2]).write_bytes(archive[:len(archive)//2])
PY
if docker exec -i "$target" "${restore[@]}" <"$scratch/incomplete.dump" >"$scratch/rejected-restore" 2>&1; then
  echo 'Incomplete archive unexpectedly restored' >&2
  exit 1
fi
container=$target
[[ $(query "SELECT to_regnamespace('$w') IS NULL AND to_regnamespace('$q') IS NULL") == t ]]
docker exec -i "$target" "${restore[@]}" <"$scratch/private.dump"
snapshot "$target" >"$scratch/after"
cmp "$scratch/before" "$scratch/after"

[[ $(state "$a") == "$size/1/1" && $(state "$b") == "$size/1/1" ]]
[[ $(query "SELECT released FROM $q.receipts WHERE account_id='$a' AND object_id='$object'") == t ]]
denied released a "$object" 100
[[ $(put a "$other" 100) == already_stored && $(put b "$object" 101) == already_stored ]]
[[ $(erase b "$other") == no_active_receipt && $(state "$a") == "$size/1/1" ]]
# Exercise actual restored ACLs. The ordinary client may neither read bytes nor call the trusted writer.
for statement in "SELECT jpeg FROM $w.images" "SELECT $w.erase('$a','$other')"; do
  if query "SET ROLE fixture_client; $statement" >"$scratch/denied-read-write" 2>&1; then exit 1; fi
  grep -q 'permission denied' "$scratch/denied-read-write"
done
if query "SET ROLE ravemap_private_write_bridge; DELETE FROM $w.images" >"$scratch/denied-delete" 2>&1; then exit 1; fi
grep -q 'permission denied' "$scratch/denied-delete"
[[ $(erase a "$other") == deleted && $(state "$a") == 0/0/0 && $(state "$b") == "$size/1/1" ]]
echo 'PASS private restore: truncated archive rejected, fresh cluster restored roles and ACLs, exact bytes and quotas, deletion tombstone, signed retry and isolated deletion.'
)
