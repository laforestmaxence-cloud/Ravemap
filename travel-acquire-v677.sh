#!/usr/bin/env bash
set -euo pipefail
: "${COG_URL:?}" "${IGN_URL:?}" "${COG_SHA:?}" "${IGN_SHA:?}"
[[ "$COG_URL" =~ ^https://www\.insee\.fr/ ]] && [[ "$IGN_URL" =~ ^https://data\.geopf\.fr/ ]]
[[ "$COG_SHA" =~ ^[a-f0-9]{64}$ && "$IGN_SHA" =~ ^[a-f0-9]{64}$ ]]
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
curl --fail --silent --show-error --proto '=https' --max-time 180 --max-filesize 300000000 "$COG_URL" -o "$work/cog.zip"
curl --fail --silent --show-error --proto '=https' --max-time 300 --max-filesize 1000000000 "$IGN_URL" -o "$work/commune.parquet"
printf '%s  %s\n' "$COG_SHA" "$work/cog.zip" "$IGN_SHA" "$work/commune.parquet" | sha256sum --check
ogr2ogr -f GeoJSON -t_srs EPSG:4326 "$work/commune.json" "$work/commune.parquet" -select INSEE_COM
python3 - "$work" "$COG_SHA" <<'PY'
import sys, importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location('convert','travel-acquire-v676.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
p=Path(sys.argv[1]);g=p/'commune.json'
r=m.convert(p/'cog.zip',g,sys.argv[2],m.digest(g.read_bytes()))
print({k:len(v) for k,v in r.items()})
if not r['positions'] or r['missing'] or r['unmatched']: raise SystemExit('Incomplete join')
PY
