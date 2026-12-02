#!/usr/bin/env bash
# Explicit opt-in; never pull missing images or use a remote Docker context.
set -euo pipefail
fail() { printf 'BLOCKED: %s\n' "$1" >&2; exit 2; }
mode=${1:-check}
case "$mode" in check|storage|classification) ;; *) fail 'expected check, storage or classification';; esac
for tool in docker node; do command -v "$tool" >/dev/null || fail "$tool unavailable"; done
[[ -z ${DOCKER_HOST:-} ]] || fail 'DOCKER_HOST override forbidden'
context=$(docker context show) || fail 'Docker context unavailable'
endpoint=$(docker context inspect "$context" --format '{{.Endpoints.docker.Host}}') || fail 'Docker endpoint unavailable'
[[ $endpoint == unix://* ]] || fail 'local Unix Docker socket required'
[[ -S ${endpoint#unix://} ]] || fail 'Docker socket unavailable'
docker image inspect postgres:17-alpine >/dev/null 2>&1 || fail 'cached PostgreSQL 17 image required'
if [[ $mode != classification ]]; then
  docker image inspect supabase/storage-api@sha256:8734d40888f525191fd089619b726c756c05ead35b46b5f4abb3721b3469b9b6 >/dev/null 2>&1 || fail 'cached pinned Storage API image required'
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
case "$mode" in
  check) printf 'READY: cached local runtime; no containers started\n';;
  storage) exec env -u RAVEMAP_STORAGE_TEST_CRANE bash "$root/design-system/private-media-v602.integration.sh";;
  classification) exec bash "$root/design-system/classification-history.integration.sh";;
esac
