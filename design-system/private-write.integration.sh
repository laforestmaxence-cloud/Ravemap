#!/usr/bin/env bash
# Offline synthetic integration, using the existing local PostgreSQL image and Pillow.
set -euo pipefail
base=$(cd "$(dirname "$0")" && pwd)
scratch=$(mktemp -d)
container=
cleanup(){
  if [[ -n "$container" ]]; then docker rm -fv "$container" >/dev/null 2>&1 || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
a=00000000-0000-0000-0000-000000000001
b=00000000-0000-0000-0000-000000000002
python3 "$base/private-write.fixture-identity.py" "$scratch" "$a" "$b"
container=$(docker run --pull=never --rm -d --network none --tmpfs /var/lib/postgresql/data:rw,size=128m --label org.ravemap.private-write=synthetic --label "org.ravemap.private-write-key=$(cat "$scratch/verification-key")" \
  -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
for _ in {1..100}; do
  if docker exec "$container" psql -h 127.0.0.1 -U postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then break; fi
  sleep 0.1
done
db=ravemap_private_quota_test
docker exec "$container" createdb -U postgres "$db"
sql=(psql -XAtq -v ON_ERROR_STOP=1 -U postgres -d "$db")
query(){ docker exec "$container" "${sql[@]}" -c "$1"; }
for file in private-quota.sql private-write.sql; do
  docker exec -i "$container" "${sql[@]}" < "$base/$file"
done
object=00000000-0000-0000-0000-000000000010
other=00000000-0000-0000-0000-000000000020
python3 - "$scratch" <<'PY'
from pathlib import Path
from PIL import Image
import sys
scratch = Path(sys.argv[1])
for color in [100, 101]:
    Image.new("RGB", (37, 19), (color,color,color)).save(scratch/f"{color}.png")
PY
python3 "$base/private-image-normalize.py" image/png "$scratch/expected.jpg" < "$scratch/100.png"
size=$(wc -c < "$scratch/expected.jpg")
q=ravemap_private_quota
w=ravemap_private_write
query "INSERT INTO $q.accounts(account_id,byte_limit) VALUES('$a',$size),('$b',$size)"
writer(){ local fixture=$1; shift
  RAVEMAP_PRIVATE_TEST_TOKEN=$(cat "$scratch/$fixture.token") python3 "$base/private-write.py" "$container" "$@"
}
put(){ writer "$1" put "$2" "${4:-image/png}" < "$scratch/$3.png"; }
erase(){ writer "$1" erase "$2"; }
state(){ query "SELECT used_bytes || '/' ||
  (SELECT count(*) FROM $q.receipts WHERE account_id='$1' AND NOT released) || '/' ||
  (SELECT count(*) FROM $w.images WHERE account_id='$1') FROM $q.accounts WHERE account_id='$1'"; }
# Every rejected identity targets an otherwise valid object and accepted image.
for invalid in anonymous other-audience expired other-issuer invalid-key; do
  if put "$invalid" "$object" 100 >"$scratch/rejection" 2>&1; then exit 1; fi
  grep -Fxq 'Invalid synthetic identity.' "$scratch/rejection"
done
[[ $(state "$a") == 0/0/0 ]]
# The normalizer rejects a mislabeled input before reserving any bytes.
if put a "$object" 100 image/jpeg >/dev/null 2>&1; then exit 1; fi
[[ $(state "$a") == 0/0/0 ]]
# A downstream insert failure must roll back the already-executed reservation.
query "CREATE FUNCTION $w.fixture_error() RETURNS trigger LANGUAGE plpgsql AS
       'BEGIN RAISE EXCEPTION ''synthetic failure''; END';
       CREATE TRIGGER fixture_fail BEFORE INSERT ON $w.images FOR EACH ROW EXECUTE FUNCTION $w.fixture_error();"
if put a "$object" 100 >/dev/null 2>&1; then exit 1; fi
[[ $(state "$a") == 0/0/0 ]]
query "DROP TRIGGER fixture_fail ON $w.images"
[[ $(put a "$object" 100) == stored ]]
[[ $(state "$a") == "$size/1/1" ]]
query "SELECT encode(jpeg,'hex') FROM $w.images WHERE account_id='$a' AND object_id='$object'" |
  python3 -c 'import sys; from pathlib import Path; assert bytes.fromhex(sys.stdin.read()) == Path(sys.argv[1]).read_bytes()' "$scratch/expected.jpg"
[[ $(put a "$object" 100) == already_stored ]]
denied(){ local actual; if actual=$(put "$2" "$3" "$4"); then return 1; fi; [[ $actual == "$1" ]]; }
denied content_conflict a "$object" 101
denied quota_exceeded a "$other" 100
[[ $(state "$a") == "$size/1/1" && $(state "$b") == 0/0/0 ]]
# B can name the same object but can only address B's own account.
[[ $(erase b "$object") == no_active_receipt && $(state "$a") == "$size/1/1" ]]
[[ $(put b "$object" 101) == stored ]]
query "BEGIN; SELECT $w.erase('$a','$object'); ROLLBACK;" >/dev/null
[[ $(state "$a") == "$size/1/1" ]]
[[ $(erase a "$object") == deleted && $(erase a "$object") == no_active_receipt ]]
[[ $(state "$a") == 0/0/0 && $(state "$b") == "$size/1/1" ]]
denied released a "$object" 100
[[ $(put a "$other" 100) == stored ]]
query "CREATE ROLE fixture_client"
[[ $(query "SELECT has_function_privilege('fixture_client','$w.put(uuid,uuid,bytea)','EXECUTE') OR
  has_table_privilege('ravemap_private_write_bridge','$w.images','INSERT') OR
  has_function_privilege('ravemap_private_write_bridge','$q.release(uuid,uuid)','EXECUTE')") == f ]]
echo 'PASS private writer: verified synthetic identity, denied cross-account deletion, normalized bytes, same-size conflict, exact retry, quota, account isolation, rollback, delete, stale retry and private privileges.'
if [[ ${1:-} == --restore ]]; then
  source "$base/private-write-restore.sh"
fi
