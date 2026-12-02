#!/usr/bin/env bash
# Called against the disposable Storage container after the API assertions.
set -euo pipefail
container=$1
database=ravemap_private_media_test
sql=(psql -XAtq -v ON_ERROR_STOP=1 -U postgres -d "$database")
query() { docker exec "$container" "${sql[@]}" -c "$1"; }
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
bucket=ravemap-private-media
name='00000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000009.png'
insert="INSERT INTO storage.objects(bucket_id,name) VALUES ('$bucket','$name')"
remove="DELETE FROM storage.objects WHERE bucket_id='$bucket' AND name='$name'"
query "$insert"
query "BEGIN; $remove; ROLLBACK"
[[ $(query "SELECT retired FROM ravemap_private_names.names WHERE name='$name'") == f ]]

wait_for_session() {
  for _ in {1..80}; do
    if [[ $(query "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='$1' AND $2)") == t ]]; then return; fi
    sleep .05
  done
  echo "Missing fixture session state: $1" >&2
  return 1
}
mkfifo "$scratch/delete"
exec {writer}<>"$scratch/delete"
docker exec -i -e PGAPPNAME=media_delete "$container" "${sql[@]}" <"$scratch/delete" >"$scratch/deleted" &
deleting=$!
printf '%s\n' "BEGIN; SET LOCAL idle_in_transaction_session_timeout='60s';" "$remove;" 'SELECT 1 AS deletion_ready;' >&"$writer"
wait_for_session media_delete "state='idle in transaction' AND query='SELECT 1 AS deletion_ready;'"
docker exec -e PGAPPNAME=media_replay "$container" "${sql[@]}" -c "$insert" >"$scratch/replay" 2>&1 &
replay=$!
wait_for_session media_replay "wait_event_type='Lock'"
printf '%s\n' 'COMMIT;' '\q' >&"$writer"
exec {writer}>&-
wait "$deleting"
if wait "$replay"; then echo 'Unexpected name reuse' >&2; exit 1; fi
grep -Fq 'Private media name retired' "$scratch/replay"
[[ $(query "SELECT retired FROM ravemap_private_names.names WHERE name='$name'") == t ]]
[[ $(query "SELECT count(*) FROM storage.objects WHERE bucket_id='$bucket' AND name='$name'") == 0 ]]
echo 'PASS concurrent metadata replay waited for deletion and was denied; rollback preserved the live name'
