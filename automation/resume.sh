#!/usr/bin/env bash
# Read-only GitHub status and local plan for a new Cloud session.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
repo=laforestmaxence-cloud/Ravemap
branch=codex/continuous-development
git status --short --branch --untracked-files=normal
incomplete=0
probe() {
  if ! "$@"; then
    echo "Vérification indisponible ($1). Diagnostic de reprise incomplet." >&2
    incomplete=1
  fi
}
queue_report() {
  gh api -H 'Accept: application/vnd.github.raw+json' \
    "repos/$repo/contents/automation-state/latest.json?ref=automation/state-v1" | node automation/resume-queue.mjs
}
probe git ls-remote --exit-code origin "refs/heads/$branch"
probe gh pr list --repo "$repo" --state open --json number,headRefName,baseRefName,title,url
probe gh run list --repo "$repo" --branch "$branch" --limit 6 --json headSha,status,conclusion,url
probe queue_report
probe node automation/writer-session.mjs status
node automation/session.mjs
exit "$incomplete"
