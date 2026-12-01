#!/usr/bin/env bash
# Read-only GitHub status and local plan for a new Cloud session.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
repo=laforestmaxence-cloud/Ravemap
branch=codex/continuous-development
git status --short --branch --untracked-files=normal
git ls-remote --exit-code origin "refs/heads/$branch"
gh pr list --repo "$repo" --state open --json number,headRefName,baseRefName,title,url
gh run list --repo "$repo" --branch "$branch" --limit 6 --json headSha,status,conclusion,url
node automation/writer-session.mjs status
node automation/session.mjs
