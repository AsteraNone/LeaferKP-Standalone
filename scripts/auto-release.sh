#!/usr/bin/env bash
# Decides whether a NEW module release has to be published because Leafer KernelPatch published a newer release.
# Used by the scheduled / dispatched run of .github/workflows/build.yml. Writes to $GITHUB_OUTPUT:
#   release=true|false   tag=vX.Y.Z (next module tag)   core_tag=vA.B.C (bundled Leafer KernelPatch release)
#
# Rules
#   - only when version.properties has leafer-kp="latest" (a pinned core is never auto-updated)
#   - only when this repository already has a release (the first release is always done by hand)
#   - new module tag = highest existing v* tag with the patch number + 1 (v0.0.3 -> v0.0.4)
set -euo pipefail
cd "$(dirname "$0")/.."

out() { echo "$1=$2" >> "${GITHUB_OUTPUT:-/dev/null}"; echo "$1=$2"; }
get_ver() { grep "^$1[[:space:]]*=" version.properties | cut -d'=' -f2 | xargs | sed 's/^"//;s/"$//'; }
api() { curl -fsS ${GITHUB_TOKEN:+-H "Authorization: Bearer $GITHUB_TOKEN"} "https://api.github.com/repos/$1"; }

CORE_REPO=$(get_ver leafer-kp-repo)
PIN=$(get_ver leafer-kp); PIN="${PIN:-latest}"
SELF="${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}"

if [[ "$PIN" != "latest" ]]; then echo "Core is pinned to $PIN, nothing to do."; out release false; exit 0; fi

CORE_TAG=$(api "$CORE_REPO/releases/latest" | jq -r '.tag_name // empty') || CORE_TAG=""
[[ -n "$CORE_TAG" ]] || { echo "Cannot read the latest $CORE_REPO release."; out release false; exit 0; }
out core_tag "$CORE_TAG"

# KernelPatch version bundled in our latest release: update.json asset -> "v0.0.3-kp0.14.0" -> 0.14.0
SELF_JSON=$(api "$SELF/releases/latest" 2>/dev/null) || SELF_JSON=""
if [[ -z "$SELF_JSON" ]]; then echo "No module release yet: publish the first one by tagging manually."; out release false; exit 0; fi
UPDATE_URL=$(echo "$SELF_JSON" | jq -r '[.assets[] | select(.name == "update.json")][0].browser_download_url // empty')
LAST_KP=""
if [[ -n "$UPDATE_URL" ]]; then
    LAST_KP=$(curl -fsSL "$UPDATE_URL" | jq -r '.version // empty' | sed -n 's/.*-kp//p') || LAST_KP=""
fi
if [[ -z "$LAST_KP" ]]; then # the last release predates update.json: do not guess, wait for one manual release
    echo "The latest module release has no update.json asset: publish one release by tagging manually first."
    out release false; exit 0
fi

if [[ "${CORE_TAG#v}" == "$LAST_KP" ]]; then
    echo "Up to date: last module release bundles Leafer KernelPatch $CORE_TAG."
    out release false; exit 0
fi

LAST_TAG=$(git tag -l 'v[0-9]*' | sort -V | tail -n 1)
LAST_TAG="${LAST_TAG:-v0.0.0}"
IFS=. read -r MA MI PA <<< "${LAST_TAG#v}"
PA="${PA%%[!0-9]*}"
NEXT="v${MA:-0}.${MI:-0}.$(( 10#${PA:-0} + 1 ))"
while git rev-parse -q --verify "refs/tags/$NEXT" >/dev/null; do # never reuse a tag
    IFS=. read -r MA MI PA <<< "${NEXT#v}"; NEXT="v$MA.$MI.$(( PA + 1 ))"
done
echo "Leafer KernelPatch $CORE_TAG is newer than the bundled $LAST_KP -> new module release $NEXT."
out release true
out tag "$NEXT"
