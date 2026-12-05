#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Invoked ONLY by V701 disposable runner with its generated name, never a remote URL.
name=${1:?disposable container required}
[[ "$name" =~ ^b05-v701-[0-9]+-[0-9]+$ ]]
[[ "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$name")" == none ]]
psql(){ docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres "$@"; }
psql < design-system/catalog-registry-v702.sql
psql < design-system/catalog-registry-v702.fixture.sql
out=$(mktemp -d);trap 'rm -rf "$out"' EXIT
psql -At -c "SELECT line FROM b05_stage.export702 ORDER BY kind,sort_key COLLATE \"C\"" > "$out/export.jsonl"
node design-system/catalog-registry-v702.parity.mjs "$out/export.jsonl"
version=$(psql -At -c 'SELECT b05_stage.version702()'); [[ "$version" =~ ^[0-9a-f]{64}$ ]]
# Two independent sessions must compete for the same expected revision. Exactly one commits.
review(){ psql -At -c "SET ROLE b05_reviewer702; INSERT INTO b05_stage.review702(snapshot,left_proof,right_proof,expected_revision,decision) VALUES ('$version','v702a','v702b',0,'$1');"; }
(review separate > "$out/a" 2>&1) & a=$!; (review verify > "$out/b" 2>&1) & b=$!
ra=0;rb=0;wait "$a" || ra=$?;wait "$b" || rb=$?
if ! { [[ "$ra" == 0 && "$rb" != 0 ]] || [[ "$rb" == 0 && "$ra" != 0 ]]; }; then cat "$out/a" "$out/b"; exit 1; fi
grep -q 'Stale decision' "$out/a" "$out/b"
[[ "$(psql -At -c 'SELECT count(*) FROM b05_stage.review702')" == 1 ]]
[[ "$(psql -At -c 'SELECT reviewer FROM b05_stage.review702')" == b05_reviewer702 ]]
psql -c "SET ROLE b05_reviewer702; INSERT INTO b05_stage.review702(snapshot,left_proof,right_proof,expected_revision,decision) VALUES ('$version','v702b','v702a',1,'verify');"
[[ "$(psql -At -c 'SELECT max(revision) FROM b05_stage.review702')" == 2 ]]
psql -At -c "SELECT b05_stage.observe('v702new')"
if psql -c "SET ROLE b05_reviewer702; INSERT INTO b05_stage.review702(snapshot,left_proof,right_proof,expected_revision,decision) VALUES ('$version','v702a','v702b',2,'verify');" > "$out/stale" 2>&1; then cat "$out/stale"; exit 1; fi
grep -q 'Stale snapshot' "$out/stale"
[[ "$(psql -At -c 'SELECT count(*) FROM b05_stage.review702')" == 2 ]]
[[ "$(psql -At -c "SELECT count(*) FROM b05_stage.history WHERE proof_id LIKE 'v702%'")" == 9 ]]
printf '%s\n' 'B05 V702 persistent review: concurrent decision, stale snapshot, history retained PASS'
psql < design-system/catalog-registry-v703.fixture.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/catalog-registry-v703.http.test.mjs
psql < design-system/import-terminal-v704.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-terminal-v704.integration.mjs

psql < design-system/import-trust-v705.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-trust-v705.integration.mjs

psql < design-system/import-retry-v706.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-retry-v706.integration.mjs

psql < design-system/import-review-v707.sql
psql < design-system/import-session-v708.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-session-v708.integration.mjs
psql < design-system/import-session-pair-v708.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-session-pair-v708.integration.mjs
psql < design-system/import-capacity-v709.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-capacity-archive-v709.integration.mjs
psql < design-system/import-archive-registry-v710.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/import-archive-registry-v710.integration.mjs
B05_DISPOSABLE_NAME="$name" node --test design-system/import-review-v707.integration.mjs

psql < design-system/provider-admission-v711.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/provider-admission-v711.integration.mjs

psql < design-system/provider-pages-v712.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/provider-pages-v712.integration.mjs

psql < design-system/provider-audit-v713.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/provider-audit-v713.integration.mjs

psql < design-system/provider-history-v714.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/provider-history-v714.integration.mjs

psql < design-system/occurrence-ledger-v715.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/occurrence-ledger-v715.integration.mjs

psql < design-system/occurrence-history-v716.sql
B05_DISPOSABLE_NAME="$name" node --test design-system/occurrence-history-v716.integration.mjs
