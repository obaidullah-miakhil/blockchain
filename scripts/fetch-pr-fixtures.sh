#!/usr/bin/env bash
# Saves the demo PRs (title, body, diff) as offline fixtures for the local mock auditor (AUDIT_PR_FIXTURES).
# Usage (repo root): bash scripts/fetch-pr-fixtures.sh [owner/repo] [PR numbers…]
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=${1:-obaidullah-miakhil/pactflow-demo-client}; shift || true
NUMS=${*:-1 2 3}
OUT=demo/pr-fixtures; mkdir -p "$OUT"
for n in $NUMS; do
  api="https://api.github.com/repos/$REPO/pulls/$n"
  meta=$(curl -sSf "$api"); diff=$(curl -sSf -H 'Accept: application/vnd.github.v3.diff' "$api")
  jq -n --argjson m "$meta" --arg d "$diff" '{title: $m.title, body: ($m.body // ""), diff: $d}' > "$OUT/${REPO//\//-}-$n.json"
  echo "saved $OUT/${REPO//\//-}-$n.json"
done
