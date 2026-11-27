#!/usr/bin/env bash
# Builds the pactflow-demo-client git repo: main + one branch per demo PR.
set -euo pipefail
SRC=$(cd "$(dirname "$0")" && pwd)
OUT=${1:?usage: build-repo.sh <output-dir>}
[ -e "$OUT" ] && { echo "$OUT already exists"; exit 1; }
mkdir -p "$OUT" && cd "$OUT"
git init -q -b main
cp -r "$SRC/base/." .
git add -A && git commit -q -m "Invoice toolkit: line-item totals and invoice objects"
branch() { # branch <name> <overlay-dir> <commit message>
  git checkout -q -b "$1" main
  cp -r "$SRC/$2/." .
  git add -A && git commit -q -m "$3"
}
branch milestone-2 pr1 "Milestone 2: PKR formatting, USD→PKR conversion, tests and docs"
branch milestone-2-partial pr2 "Milestone 2: PKR formatting and conversion"
branch milestone-2-wip pr3 "Milestone 2: formatPKR"
git checkout -q main
git log --oneline --all --graph
