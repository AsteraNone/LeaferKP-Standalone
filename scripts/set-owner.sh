#!/usr/bin/env bash
# Replaces the AsteraNone placeholder with your GitHub user/organisation name.
# usage: scripts/set-owner.sh <github-user-or-org>
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: $0 <github-user-or-org>"; exit 1; }
cd "$(dirname "$0")/.."
grep -rIl --exclude-dir=.git --exclude-dir=node_modules 'AsteraNone' . | while read -r f; do
  sed -i "s/AsteraNone/$1/g" "$f"; echo "updated $f"
done
