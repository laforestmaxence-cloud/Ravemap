#!/usr/bin/env bash
# Real Storage API and PostgreSQL on an isolated loopback namespace.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
database=ravemap_private_media_test
source=supabase/storage-api@sha256:8734d40888f525191fd089619b726c756c05ead35b46b5f4abb3721b3469b9b6
db=$(docker run --pull=never --network none --rm -e POSTGRES_HOST_AUTH_METHOD=trust -d postgres:17-alpine)
api=
cleanup() {
  if [[ -n "$api" && "$api" != "$db" ]]; then docker rm -fv "$api" >/dev/null 2>&1 || true; fi
  docker rm -fv "$db" >/dev/null 2>&1 || true
}
trap cleanup EXIT
for ((i=0;i<30;i++)); do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$db" createdb -U postgres "$database"
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$database" <<'SQL'
CREATE SCHEMA auth;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT (auth.jwt()->>'sub')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO PUBLIC;
SQL

export AUTH_JWT_SECRET
AUTH_JWT_SECRET=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')
storage_env=(
  -e AUTH_JWT_SECRET -e DB_INSTALL_ROLES=true
  -e "DATABASE_URL=postgres://postgres@127.0.0.1:5432/$database"
  -e STORAGE_BACKEND=file -e FILE_STORAGE_BACKEND_PATH=/tmp/ravemap-objects
  -e TENANT_ID=ravemap-fixture -e REGION=local -e GLOBAL_S3_BUCKET=ravemap-fixture
  -e FILE_SIZE_LIMIT=10485760
)
runtime_node=node
start_embedded() {
  docker exec -d -w "$runtime/app" "${storage_env[@]}" -e VERSION=1.25.7 "$api" \
    sh -c 'echo $$ >/tmp/ravemap-storage.pid; exec "$1" dist/start/server.js >/tmp/ravemap-storage.log 2>&1' sh "$runtime_node"
}
if [[ -n "${RAVEMAP_STORAGE_TEST_CRANE:-}" ]]; then
  # The vfs driver can duplicate every image layer. Stream the pinned amd64
  # runtime into the existing, network-isolated Alpine test container instead.
  runtime=/tmp/ravemap-storage-runtime
  docker exec "$db" mkdir -p "$runtime"
  "$RAVEMAP_STORAGE_TEST_CRANE" export "$source" - |
    docker exec -i "$db" tar -xf - -C "$runtime" app usr/local/bin/node
  runtime_node="$runtime/usr/local/bin/node"
  api=$db
  start_embedded
else
  api=$(docker run --pull=never --network "container:$db" -d "${storage_env[@]}" "$source")
fi

ready() {
  docker exec "$api" "$runtime_node" -e '
  (async () => {
    for(let i=0;i<30;i++) {
      try { if((await fetch("http://127.0.0.1:5000/status", { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
      await new Promise(resolve => setTimeout(resolve,1000));
    }
    process.exitCode=1;
  })()
'
}
if ! ready; then
  if [[ "$api" == "$db" ]]; then
    docker exec "$api" tail -35 /tmp/ravemap-storage.log >&2
  else
    docker logs --tail 35 "$api" >&2
  fi
  exit 1
fi
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$database" < design-system/private-media-v601.sql
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$database" < design-system/private-media-retire-v618.sql
for module in private-media-object-files-v619.mjs private-media-reconcile-v614.mjs private-media-ledger-v615.mjs private-media-v602.integration.mjs; do
  docker cp "design-system/$module" "$api:/tmp/$module"
done
docker exec -e AUTH_JWT_SECRET "$api" "$runtime_node" /tmp/private-media-v602.integration.mjs
docker exec "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$database" -Atqc \
  "SELECT count(*) FROM storage.objects WHERE bucket_id = 'ravemap-private-media'" | grep -Fxq 1
# Restart the API but retain its file backend, metadata and fixture ledger.
if [[ "$api" == "$db" ]]; then
  # Simulate abrupt process loss in the shared namespace. A zombie can retain
  # its PID after exit, so check that the old listener actually disappeared.
  docker exec "$api" sh -ec 'kill -KILL "$(cat /tmp/ravemap-storage.pid)"'
  docker exec "$api" "$runtime_node" -e '
    (async()=>{
      for(let i=0;i<50;i++){
        try{await fetch("http://127.0.0.1:5000/status",{signal:AbortSignal.timeout(200)});}
        catch{return;}
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      process.exitCode=1;
    })();'
  start_embedded
else
  docker restart "$api" >/dev/null
fi
ready
RETIRED_EMPTY_KEYS=$(docker exec "$db" psql -XAtq -v ON_ERROR_STOP=1 -U postgres -d "$database" -c "
  SELECT names.name FROM ravemap_private_names.names
  WHERE retired AND NOT EXISTS (SELECT 1 FROM storage.objects o
    WHERE o.bucket_id='ravemap-private-media' AND o.name=names.name)")
export RETIRED_EMPTY_KEYS
docker exec -e RETIRED_EMPTY_KEYS -e AUTH_JWT_SECRET "$api" "$runtime_node" /tmp/private-media-v602.integration.mjs --after-restart
docker exec "$db" psql -XAtq -U postgres -d "$database" -c \
  "SELECT count(*) FROM ravemap_private_names.names WHERE retired" | grep -Fxq 2
bash design-system/private-media-retire-v618.test.sh "$db"

# Apply the trusted-ingress candidate after testing the earlier member-write policies.
docker exec "$db" createdb -U postgres ravemap_private_quota_test
for fixture in design-system/private-quota.sql design-system/private-receipts-v620.sql; do
  docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_private_quota_test < "$fixture"
done
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$database" < design-system/private-policies-v620.sql
docker cp design-system/private-http-v620.mjs "$api:/tmp/private-http-v620.mjs"
python3 design-system/private-bridge-v620.test.py "$db" "$api" "$runtime_node"
