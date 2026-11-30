#!/usr/bin/env bash
set -euo pipefail
c="${1:?container required}"
[[ "$c" == ravemap-geo-test ]] || exit 2
q(){ docker exec "$c" psql -X -v ON_ERROR_STOP=1 -U postgres "$@"; }
q -f /tmp/social-accounts-v508.sql
trap 'q -c "DROP SCHEMA social_v508 CASCADE; DROP ROLE social_client_v508; DROP ROLE social_anon_v508;" >/dev/null' EXIT
a=00000000-0000-0000-0000-000000000001
b=00000000-0000-0000-0000-000000000002
q -c "INSERT INTO social_v508.accounts VALUES ('$a','a@example.invalid'),('$b','b@example.invalid');"
q -c "BEGIN; INSERT INTO social_v508.friendships VALUES ('$a','$b',false); SELECT pg_sleep(1); COMMIT;" &
p=$!
sleep 0.2
q -c "INSERT INTO social_v508.blocks VALUES ('$b','$a');"
wait "$p"
[[ "$(q -Atqc 'SELECT count(*) FROM social_v508.friendships')" == 0 ]]
if q -c "INSERT INTO social_v508.friendships VALUES ('$a','$b',false);"; then echo 'blocked request accepted'; exit 1; fi
echo 'PASS concurrent block and friend request'
