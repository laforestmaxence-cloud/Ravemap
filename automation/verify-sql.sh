#!/usr/bin/env bash
# Run the versioned SQL suites in an isolated PostgreSQL container.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
# The vfs driver duplicates entire filesystems for containers. In a tight workspace,
# copy the same static PostgREST binary before starting the isolated database.
api_tmp=
api_image_container=
database_container=
cleanup() {
  if [[ -n "$database_container" ]]; then docker rm -fv "$database_container" >/dev/null 2>&1 || true; fi
  if [[ -n "$api_image_container" ]]; then docker rm -v "$api_image_container" >/dev/null 2>&1 || true; fi
  if [[ -n "$api_tmp" ]]; then rm -rf "$api_tmp"; fi
}
trap cleanup EXIT
if [[ "${1:-}" == --postgrest && "${RAVEMAP_SQL_SINGLE_CONTAINER:-}" == 1 ]]; then
  api_tmp=$(mktemp -d)
  api_image_container=$(docker create --network none postgrest/postgrest:v12.2.3)
  docker cp -L "$api_image_container:/bin/postgrest" "$api_tmp/postgrest"
  docker rm -v "$api_image_container" >/dev/null
  api_image_container=
fi
database_container=$(docker run --network none --rm --tmpfs /var/lib/postgresql/data:rw,size=256m \
  --tmpfs /opt/ravemap-fixture:rw,exec,size=32m --name ravemap-geo-test -e POSTGRES_HOST_AUTH_METHOD=trust -d postgres:17-alpine)
if [[ -n "$api_tmp" ]]; then
  docker exec -i "$database_container" sh -ec 'cat > /opt/ravemap-fixture/postgrest && chmod 755 /opt/ravemap-fixture/postgrest' < "$api_tmp/postgrest"
  docker exec --user postgres "$database_container" /opt/ravemap-fixture/postgrest --version
fi
# The image starts a temporary Unix-socket-only server during init.
# Wait for the final TCP server, not that transient socket.
ready=0
for i in $(seq 1 30); do
  if docker exec ravemap-geo-test psql -h 127.0.0.1 -U postgres -d postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [ "$ready" != 1 ]; then docker logs ravemap-geo-test; exit 1; fi
docker cp design-system/geo-transverse-v495.sql ravemap-geo-test:/tmp/geo-transverse-v495.sql
docker cp design-system/geo-transverse-v495.test.sql ravemap-geo-test:/tmp/geo-transverse-v495.test.sql
docker exec ravemap-geo-test psql -U postgres -f /tmp/geo-transverse-v495.test.sql
docker exec ravemap-geo-test createdb -U postgres ravemap_v578_test
docker cp sql/ravemap_v418_verified_location_without_deleted.sql ravemap-geo-test:/tmp/ravemap_v418_verified_location_without_deleted.sql
docker cp sql/ravemap_v424_reversible_queue_quarantine.sql ravemap-geo-test:/tmp/ravemap_v424_reversible_queue_quarantine.sql
docker cp sql/ravemap_v422_guarded_publication.sql ravemap-geo-test:/tmp/ravemap_v422_guarded_publication.sql
docker cp design-system/geo-publication-v578.sql ravemap-geo-test:/tmp/geo-publication-v578.sql
docker cp design-system/geo-publication-v578.test.sql ravemap-geo-test:/tmp/geo-publication-v578.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v578_test -f /tmp/geo-publication-v578.test.sql
docker exec ravemap-geo-test createdb -U postgres ravemap_v579_test
docker cp sql/ravemap_v400_transverse_state.sql ravemap-geo-test:/tmp/ravemap_v400_transverse_state.sql
docker cp sql/ravemap_v402_private_review_capture.sql ravemap-geo-test:/tmp/ravemap_v402_private_review_capture.sql
docker cp design-system/transverse-import-v579.test.sql ravemap-geo-test:/tmp/transverse-import-v579.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v579_test -f /tmp/transverse-import-v579.test.sql
bash design-system/transverse-concurrent-v581.sh ravemap-geo-test
docker exec ravemap-geo-test createdb -U postgres ravemap_v582_contract_test
docker cp design-system/transverse-finish-v582.sql ravemap-geo-test:/tmp/transverse-finish-v582.sql
docker cp design-system/transverse-finish-v582.rollback.sql ravemap-geo-test:/tmp/transverse-finish-v582.rollback.sql
docker cp design-system/transverse-finish-v582.test.sql ravemap-geo-test:/tmp/transverse-finish-v582.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v582_contract_test -f /tmp/transverse-finish-v582.test.sql
node design-system/transverse-http-sql-v583.integration.mjs ravemap-geo-test
docker exec ravemap-geo-test dropdb -U postgres ravemap_v582_contract_test
docker exec ravemap-geo-test createdb -U postgres ravemap_v582_contract_test
node design-system/transverse-publication-v584.integration.mjs ravemap-geo-test
docker cp sql/ravemap_v354_datatourisme_raw.sql ravemap-geo-test:/tmp/ravemap_v354_datatourisme_raw.sql
docker cp sql/ravemap_v355_datatourisme_changes.sql ravemap-geo-test:/tmp/ravemap_v355_datatourisme_changes.sql
bash design-system/datatourisme-v588.integration.sh ravemap-geo-test
docker cp design-system/datatourisme-current-v589.sql ravemap-geo-test:/tmp/datatourisme-current-v589.sql
docker cp design-system/datatourisme-current-v589.test.sql ravemap-geo-test:/tmp/datatourisme-current-v589.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v588_datatourisme_test -f /tmp/datatourisme-current-v589.test.sql
docker cp supabase/patches/v28.1-batched-import.sql ravemap-geo-test:/tmp/v28.1-batched-import.sql
docker cp design-system/datatourisme-finish-v590.sql ravemap-geo-test:/tmp/datatourisme-finish-v590.sql
docker cp design-system/datatourisme-finish-v590.test.sql ravemap-geo-test:/tmp/datatourisme-finish-v590.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v588_datatourisme_test -f /tmp/datatourisme-finish-v590.test.sql
sed -n '/^create function public[.]ravemap_v273_import/,$p' supabase/patches/v27.3-provider-registry.sql | docker exec -i ravemap-geo-test sh -c 'cat > /tmp/v27.3-provider-import.sql'
docker cp supabase/patches/v27.5-periods.sql ravemap-geo-test:/tmp/v27.5-periods.sql
docker cp supabase/patches/v27.6-occurrence-identity.sql ravemap-geo-test:/tmp/v27.6-occurrence-identity.sql
# Load the historical RLS statements without the following provider cron registration.
sed '/^select cron[.]schedule/,$d' supabase/patches/v27.6-public-periods-schedule.sql | docker exec -i ravemap-geo-test sh -c 'cat > /tmp/v27.6-period-policies.sql'
docker cp design-system/datatourisme-page-v591.sql ravemap-geo-test:/tmp/datatourisme-page-v591.sql
docker cp design-system/datatourisme-period-review-v593.sql ravemap-geo-test:/tmp/datatourisme-period-review-v593.sql
docker cp supabase/patches/v32.1-admin-wrapper.sql ravemap-geo-test:/tmp/v32.1-admin-wrapper.sql
docker cp design-system/datatourisme-admin-review-v595.sql ravemap-geo-test:/tmp/datatourisme-admin-review-v595.sql
docker cp design-system/datatourisme-page-v591.test.sql ravemap-geo-test:/tmp/datatourisme-page-v591.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_v588_datatourisme_test -f /tmp/datatourisme-page-v591.test.sql
bash design-system/datatourisme-restore-v598.integration.sh ravemap-geo-test
docker cp design-system/attendance-transaction-v505.sql ravemap-geo-test:/tmp/attendance-transaction-v505.sql
docker cp design-system/attendance-transaction-v505.test.sql ravemap-geo-test:/tmp/attendance-transaction-v505.test.sql
docker exec ravemap-geo-test psql -U postgres -f /tmp/attendance-transaction-v505.test.sql
bash design-system/attendance-concurrent-v506.sh ravemap-geo-test
docker cp design-system/social-accounts-v508.sql ravemap-geo-test:/tmp/social-accounts-v508.sql
docker cp design-system/social-accounts-v508.test.sql ravemap-geo-test:/tmp/social-accounts-v508.test.sql
docker exec ravemap-geo-test psql -U postgres -f /tmp/social-accounts-v508.test.sql
docker cp design-system/social-content-v509.sql ravemap-geo-test:/tmp/social-content-v509.sql
docker cp design-system/social-content-v509.test.sql ravemap-geo-test:/tmp/social-content-v509.test.sql
docker exec ravemap-geo-test psql -U postgres -f /tmp/social-content-v509.test.sql
bash design-system/social-block-concurrent-v515.sh ravemap-geo-test
docker exec ravemap-geo-test createdb -U postgres ravemap_private_account_test
for fixture in supabase/patches/v29.4-private-profiles.sql supabase/patches/v30.0-outing-style.sql \
  supabase/patches/v31.1-private-exploration.sql design-system/private-account-v597.test.sql; do
  docker cp "$fixture" ravemap-geo-test:/tmp/
done
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_private_account_test -f /tmp/private-account-v597.test.sql

docker exec ravemap-geo-test createdb -U postgres ravemap_private_media_test
docker cp design-system/private-media-v601.sql ravemap-geo-test:/tmp/private-media-v601.sql
docker cp design-system/private-media-v601.test.sql ravemap-geo-test:/tmp/private-media-v601.test.sql
docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -U postgres -d ravemap_private_media_test -f /tmp/private-media-v601.test.sql

if [[ "${1:-}" == --postgrest ]]; then
  docker exec ravemap-geo-test psql -X -v ON_ERROR_STOP=1 -v postgrest_fixture=1 -U postgres \
    -d ravemap_v588_datatourisme_test -f /tmp/datatourisme-page-v591.test.sql
  node design-system/datatourisme-admin-review-v595.integration.mjs ravemap-geo-test
fi
