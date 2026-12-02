#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export FIXTURE_TMP="$tmp"
printf 'synthetic binary bytes\n' > "$tmp/source"
cat > "$tmp/docker" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
if [[ "$1 $2 $3" == 'exec -i fixture' ]]; then
  [[ "$4 $5" == 'sh -ec' && "$6" == *'cat > /opt/ravemap-fixture/postgrest'* && "$6" == *'chmod 755'* ]]
  cat > "$FIXTURE_TMP/installed"
elif [[ "$*" == 'exec --user postgres fixture /opt/ravemap-fixture/postgrest --version' ]]; then
  cmp "$FIXTURE_TMP/source" "$FIXTURE_TMP/installed"
  [[ "${FAIL_VERSION:-0}" == 0 ]]
else
  exit 99
fi
MOCK
chmod +x "$tmp/docker"
export PATH="$tmp:$PATH"
bash install-fixture-postgrest.sh "$tmp/source" fixture
if FAIL_VERSION=1 bash install-fixture-postgrest.sh "$tmp/source" fixture; then exit 1; fi
if bash install-fixture-postgrest.sh "$tmp/missing" fixture; then exit 1; fi
printf 'PASS PostgREST staging: stream bytes, check execution as postgres, fail closed\n'
