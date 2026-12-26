#!/usr/bin/env bash
# Points this repository at another GitHub user/organisation: build config, update links and docs.
# usage: bash scripts/set-owner.sh <github-user-or-org>
#
# The current owner is read from version.properties, so it can be run again at any time.
# Only repository links of the form "<owner>/Leafer..." are changed, never this script.
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: bash $0 <github-user-or-org>"; exit 1; }
NEW=$1
[[ $NEW =~ ^[A-Za-z0-9]([A-Za-z0-9-]{0,38})$ ]] || { echo "error: '$NEW' is not a GitHub user or organisation name"; exit 1; }
cd "$(dirname "$0")/.."

OLD=$(sed -n 's/^leafer-kp-repo="\([^/"]*\)\/.*/\1/p' version.properties)
[ -n "$OLD" ] || { echo "error: cannot read leafer-kp-repo from version.properties"; exit 1; }
[ "$OLD" != "$NEW" ] || { echo "already set to $NEW, nothing to do"; exit 0; }

{ grep -rIlF --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=out --exclude-dir=webroot \
    --exclude=set-owner.sh "$OLD/Leafer" . || true; } | while IFS= read -r f; do
  sed -i "s|$OLD/Leafer|$NEW/Leafer|g" "$f"; echo "updated $f"
done
