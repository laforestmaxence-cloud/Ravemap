#!/usr/bin/env bash
# B02: independent PostgreSQL sessions; no provider, Supabase or production.
set -euo pipefail
container="$1"
[[ "$container" == ravemap-geo-test ]] || exit 2
db=ravemap_v581_concurrent_test
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
psqlc(){ docker exec "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" "$@"; }
query(){ psqlc -Atqc "$1"; }
docker exec "$container" createdb -U postgres "$db"
# Use the exact V579 setup and candidate body rather than a parallel mock.
# Rewrite only the disposable database name and candidate schema so other sessions can call it.
testfile="$here/transverse-import-v579.test.sql"
{
  sed -n '/^DO \$\$ BEGIN$/,/^\\ir ravemap_v402_private_review_capture.sql$/p' "$testfile" |
    sed -e 's/ravemap_v579_test/ravemap_v581_concurrent_test/g' -e 's@^\\ir @\\i /tmp/@'
  echo 'CREATE SCHEMA v581_test_only;'
  sed -n '/^CREATE FUNCTION pg_temp.finish_atomic(/,/^END \$\$;$/p' "$testfile" |
    sed 's/pg_temp\.finish_atomic/v581_test_only.finish_atomic/'
  echo 'REVOKE ALL ON SCHEMA v581_test_only FROM PUBLIC,anon,authenticated,service_role;'
} >"$tmp/setup.sql"
grep -q '^CREATE FUNCTION v581_test_only.finish_atomic(' "$tmp/setup.sql"
grep -q "^ IF current_database()<>'ravemap_v581_concurrent_test'" "$tmp/setup.sql"
docker exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -f - <"$tmp/setup.sql"
# Poll actual wait states, not just timing. A holds its transaction open while B must block.
wait_state(){
 local app="$1" condition="$2"
 for i in $(seq 1 50); do
  if [[ "$(query "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND application_name='$app' AND $condition)")" == t ]]; then return 0; fi
  sleep 0.05
 done
 echo "expected PostgreSQL wait state absent: $app $condition" >&2
 return 1
}
race(){
 local first="$1" second="$2" snapshot="$3" expected_a="$4" expected_b="$5"
 local writer
 mkfifo "$tmp/writer"
 exec {writer}<>"$tmp/writer"
 docker exec -i -e PGAPPNAME=v581_first "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -Atq <"$tmp/writer" >"$tmp/a" &
 local a=$!
 printf '%s\n' "SET idle_in_transaction_session_timeout='90s';" 'BEGIN;' "$first;" 'SELECT 581 AS writer_ready;' >&"$writer"
 wait_state v581_first "state='idle in transaction' AND query='SELECT 581 AS writer_ready;'"
 docker exec -e PGAPPNAME=v581_second "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -Atqc "$second" >"$tmp/b" &
 local b=$!
 wait_state v581_second "wait_event_type='Lock'"
 [[ "$(query "$snapshot")" == t ]]
 printf '%s\n' 'COMMIT;' '\q' >&"$writer"
 exec {writer}>&-
 wait "$a"; wait "$b"
 rm "$tmp/writer"
 grep -Fxq "$expected_a" "$tmp/a"
 grep -Fxq "$expected_b" "$tmp/b"
}
claim="SELECT public.ravemap_transverse_claim_v400()->>'status'"
race "$claim" "$claim" "SELECT lease IS NULL FROM ravemap_quality_private.transverse_state_v400 WHERE id=1" claimed busy
[[ "$(query 'SELECT sum(reserved) FROM ravemap_quality_private.transverse_quota_v400')" == 100 ]]
echo 'PASS B02 real concurrent claims: blocked competitor, single lease and quota reservation'
token=$(query 'SELECT lease FROM ravemap_quality_private.transverse_state_v400 WHERE id=1')
event='[{"uid":"581","updatedAt":"2026-01-02T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}}}]'
finish="SELECT v581_test_only.finish_atomic('$token',200,1,'$event','[\"page1\"]')->>'status'"
race "$finish" "$finish" "SELECT NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400) AND NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402) AND EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE id=1 AND cursor IS NULL AND lease='$token')" success invalid_lease
[[ "$(query "SELECT (SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400)=1 AND (SELECT count(*) FROM ravemap_quality_private.transverse_review_v402)=1 AND EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.uid='581' AND r.payload=q.payload) AND EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='[\"page1\"]' AND lease IS NULL)")" == t ]]
echo 'PASS B02 real concurrent finish: no partial visibility, one commit, duplicate token rejected'
# Final page and new window after a retryable error.
token=$(query "SELECT public.ravemap_transverse_claim_v400()->>'token'")
window=$(query 'SELECT window_end::text FROM ravemap_quality_private.transverse_state_v400 WHERE id=1')
[[ "$(query "SELECT v581_test_only.finish_atomic('$token',503,NULL,'[]',NULL,'provider_unavailable')->>'status'")" == failed ]]
[[ "$(query "SELECT cursor='[\"page1\"]' AND window_end='$window'::timestamptz AND lease IS NULL FROM ravemap_quality_private.transverse_state_v400 WHERE id=1")" == t ]]
token=$(query "SELECT public.ravemap_transverse_claim_v400()->>'token'")
[[ "$(query "SELECT v581_test_only.finish_atomic('$token',200,1,'$event',NULL)->>'status'")" == success ]]
[[ "$(query "SELECT cursor IS NULL AND lease IS NULL AND window_start IS NULL AND window_end IS NULL AND watermark='$window'::timestamptz-interval '5 minutes' FROM ravemap_quality_private.transverse_state_v400 WHERE id=1")" == t ]]
token=$(query "SELECT public.ravemap_transverse_claim_v400()->>'token'")
[[ "$(query "SELECT window_start=watermark AND lease='$token' FROM ravemap_quality_private.transverse_state_v400 WHERE id=1")" == t ]]
echo 'PASS B02 pagination: retry retains cursor/window; final page advances watermark with overlap'
