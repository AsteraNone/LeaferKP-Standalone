#!/usr/bin/env bash
# Replaces the YOUR_GITHUB_USERNAME placeholder with your GitHub user/organisation name.
# usage: scripts/set-owner.sh <github-user-or-org>
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: $0 <github-user-or-org>"; exit 1; }
cd "$(dirname "$0")/.."
grep -rIl --exclude-dir=.git --exclude-dir=node_modules 'YOUR_GITHUB_USERNAME' . | while read -r f; do
  sed -i "s/YOUR_GITHUB_USERNAME/$1/g" "$f"; echo "updated $f"
done
