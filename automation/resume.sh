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
remote_sha=
if remote_ref=$(git ls-remote --exit-code origin "refs/heads/$branch"); then
  printf '%s\n' "$remote_ref"
  remote_sha=${remote_ref%%$'\t'*}
else
  echo "Tête distante indisponible. Diagnostic de reprise incomplet." >&2
  incomplete=1
fi
probe gh pr list --repo "$repo" --state open --json number,headRefName,baseRefName,title,url
if [[ -n "$remote_sha" ]]; then
  if runs=$(gh api --paginate "repos/$repo/commits/$remote_sha/check-runs?per_page=100" | jq -cs --arg sha "$remote_sha" '
      [.[].check_runs[] | {name, headSha: .head_sha, status, conclusion, url: .html_url}]
      | if all(.[]; .headSha == $sha) then . else error("SHA de contrôle inattendu") end'); then
    printf '%s\n' "$runs"
    if [[ "$runs" == "[]" ]]; then
      echo "Aucune CI visible au SHA $remote_sha ; revérifier au prochain cycle." >&2
      incomplete=1
    elif jq -e 'any(.[]; .status == "completed" and (.conclusion != "success" and .conclusion != "skipped" and .conclusion != "neutral"))' <<<"$runs" >/dev/null; then
      jq -r '.[] | select(.status == "completed" and (.conclusion != "success" and .conclusion != "skipped" and .conclusion != "neutral")) | "CI à examiner : \(.name) — \(.conclusion) — \(.url)"' <<<"$runs" >&2
      incomplete=1
    fi
  else
    echo "Lecture des CI indisponible au SHA $remote_sha." >&2
    incomplete=1
  fi
fi
probe queue_report
probe node automation/writer-session.mjs status
node automation/session.mjs
exit "$incomplete"
