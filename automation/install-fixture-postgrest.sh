#!/usr/bin/env bash
# Stream into the running container's mounted tmpfs, not its underlying layer.
set -euo pipefail
[[ $# == 2 && -s "$1" && -n "$2" ]] || exit 2
docker exec -i "$2" sh -ec 'umask 022; cat > /opt/ravemap-fixture/postgrest; chmod 755 /opt/ravemap-fixture/postgrest' < "$1"
docker exec --user postgres "$2" /opt/ravemap-fixture/postgrest --version
