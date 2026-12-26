#!/bin/bash
# Builds the flashable module zip:  ./build.sh [clean]
#
# Versions are resolved automatically (override with env vars):
#   module version      LEAFER_SA_VERSION  > tag of this build (v0.0.2) > <last tag>-dev.<n> > version.properties
#   KernelPatch version LEAFER_KP_VERSION  > tag of the bundled Leafer KernelPatch release > version.properties
set -o pipefail
cd "$(dirname "$0")"

if [[ $1 == "clean" ]]; then
    rm -rf out module/bin module/webroot
    exit 0
fi

mkdir -p out module/bin module/webroot

# Read values from version.properties
get_ver() {
    [ -f version.properties ] && grep "^$1[[:space:]]*=" version.properties | cut -d'=' -f2 | xargs | sed 's/^"//;s/"$//'
}

LEAFER_KP_REPO=$(get_ver "leafer-kp-repo")
VERSION_LEAFER_KP=$(get_ver "leafer-kp"); VERSION_LEAFER_KP="${VERSION_LEAFER_KP:-latest}"
VERSION_MAGISKBOOT=$(get_ver "magiskboot"); VERSION_MAGISKBOOT="${VERSION_MAGISKBOOT:-latest}"

# This repository (used for update.json / links): GitHub Actions provides it, otherwise derive it from the owner
SA_REPO="${GITHUB_REPOSITORY:-${LEAFER_KP_REPO%%/*}/LeaferKP-Standalone}"

# ---- GitHub release helpers ----
fetch_release() { # <repo> <tag|latest>  -> prints release JSON
    local url="https://api.github.com/repos/$1/releases"
    if [[ "$2" == "latest" ]]; then url="$url/latest"; else url="$url/tags/$2"; fi
    local auth=()
    [[ -n "$GITHUB_TOKEN" ]] && auth=(-H "Authorization: Bearer $GITHUB_TOKEN")
    curl -fsS "${auth[@]}" "$url"
}

download_assets() { # <release-json> <patterns...>  -> module/bin/<asset>
    local release_json="$1"; shift
    local pattern
    for pattern in "$@"; do
        local regex="${pattern//\*/.*}"
        local asset_data
        asset_data=$(echo "$release_json" | jq -r ".assets[] | select(.name | test(\"$regex\")) | .name + \"\t\" + .browser_download_url" | head -n 1)
        if [[ -z "$asset_data" ]]; then
            echo "Error: Could not find asset matching $pattern"
            return 1
        fi
        local asset_name download_url
        asset_name=$(echo "$asset_data" | cut -f1)
        download_url=$(echo "$asset_data" | cut -f2)
        echo "Downloading $asset_name from $download_url"
        curl -fL "$download_url" -o "module/bin/$asset_name" || return 1
    done
}

# Verify the downloaded core binaries against the SHA256SUMS published with the release.
# (Set LEAFER_ALLOW_UNVERIFIED=1 only for old releases that do not ship SHA256SUMS.)
verify_core_checksums() { # <release-json>  (files are still named like the release assets)
    local sums_url exp act f
    sums_url=$(echo "$1" | jq -r '.assets[] | select(.name == "SHA256SUMS") | .browser_download_url' | head -n 1)
    if [[ -z "$sums_url" ]]; then
        if [[ -n "$LEAFER_ALLOW_UNVERIFIED" ]]; then
            echo "Warning: release has no SHA256SUMS - binaries NOT verified (LEAFER_ALLOW_UNVERIFIED set)"
            return 0
        fi
        echo "Error: the core release has no SHA256SUMS asset; refusing to bundle unverified binaries."
        return 1
    fi
    curl -fL "$sums_url" -o out/core.SHA256SUMS || return 1
    for f in kpatch-android kpimg-linux kptools-android; do
        exp=$(awk -v n="$f" '$2 == n || $2 == "*" n { print $1 }' out/core.SHA256SUMS | head -n 1)
        if [[ -z "$exp" ]]; then echo "Error: $f is not listed in SHA256SUMS"; return 1; fi
        act=$(sha256sum "module/bin/$f" | cut -d' ' -f1)
        if [[ "$exp" != "$act" ]]; then
            echo "Error: SHA-256 mismatch for $f (expected $exp, got $act)"
            rm -f "module/bin/$f"
            return 1
        fi
        echo "Verified $f ($act)"
    done
}

# ---- 1. Leafer KernelPatch release: gives us the binaries AND the KernelPatch version ----
CORE_JSON=""
if CORE_JSON=$(fetch_release "$LEAFER_KP_REPO" "$VERSION_LEAFER_KP"); then
    KP_TAG=$(echo "$CORE_JSON" | jq -r '.tag_name // empty')
else
    CORE_JSON=""
    if [[ ! -f "module/bin/kpatch" || ! -f "module/bin/kpimg" || ! -f "module/bin/kptools" ]]; then
        echo "Error: cannot read release $LEAFER_KP_REPO $VERSION_LEAFER_KP"
        exit 1
    fi
    echo "Warning: cannot read the Leafer KernelPatch release, using the binaries in module/bin"
fi
KP_VERSION="${LEAFER_KP_VERSION:-${KP_TAG#v}}"
KP_VERSION="${KP_VERSION:-$(get_ver "kernelpatch-version")}"

# ---- 2. Module version ----
resolve_module_version() {
    if [[ -n "$LEAFER_SA_VERSION" ]]; then echo "${LEAFER_SA_VERSION#v}"; return; fi
    if [[ "$GITHUB_REF_TYPE" == "tag" && "$GITHUB_REF_NAME" == v* ]]; then echo "${GITHUB_REF_NAME#v}"; return; fi
    local t
    if t=$(git describe --tags --exact-match --match 'v[0-9]*' 2>/dev/null); then echo "${t#v}"; return; fi
    if t=$(git describe --tags --abbrev=0 --match 'v[0-9]*' 2>/dev/null); then
        echo "${t#v}-dev.$(git rev-list --count "$t"..HEAD 2>/dev/null || echo 0)"; return
    fi
    get_ver "module-version"
}
MODULE_VERSION=$(resolve_module_version)
MODULE_VERSION="${MODULE_VERSION:-0.0.1}"

# versionCode = major*10000 + minor*100 + patch (a "-dev.N"/"-beta" suffix is ignored)
IFS=. read -r V_MAJOR V_MINOR V_PATCH <<< "${MODULE_VERSION%%-*}"
num() { local n="${1%%[!0-9]*}"; echo "${n:-0}"; }
VERSION_CODE=$(( 10#$(num "$V_MAJOR") * 10000 + 10#$(num "$V_MINOR") * 100 + 10#$(num "$V_PATCH") ))
FULL_VERSION="v${MODULE_VERSION}-kp${KP_VERSION}"
echo "Leafer KP Standalone ${FULL_VERSION} (versionCode ${VERSION_CODE}), repo ${SA_REPO}"

# ---- 3. WebUI (About page shows the resolved versions) ----
(
    cd webui || exit 1
    export LEAFER_SA_VERSION="$MODULE_VERSION" LEAFER_KP_VERSION="$KP_VERSION" LEAFER_KP_REPO LEAFER_SA_REPO="$SA_REPO"
    pnpm install --frozen-lockfile && pnpm build
) || { echo "Error: WebUI build failed"; exit 1; }

# ---- 4. Binaries ----
# Fetch Leafer KernelPatch binaries (kpatch, kpimg, kptools)
# Binaries downloaded by an earlier run for another release are stale: the zip would be labelled with the
# new version but contain the old ones. (Binaries you put in module/bin yourself have no out/core.tag and are kept.)
if [[ -n "$KP_TAG" && -f out/core.tag && "$(cat out/core.tag)" != "$KP_TAG" ]]; then
    rm -f module/bin/kpatch module/bin/kptools module/bin/kpimg out/core.tag
fi
if [[ ! -f "module/bin/kpatch" || ! -f "module/bin/kpimg" || ! -f "module/bin/kptools" ]]; then
    download_assets "$CORE_JSON" "kpatch-android" "kpimg-linux" "kptools-android" || exit 1
    verify_core_checksums "$CORE_JSON" || exit 1

    mv module/bin/kpatch-android module/bin/kpatch
    mv module/bin/kptools-android module/bin/kptools
    mv module/bin/kpimg-linux module/bin/kpimg
    echo "$KP_TAG" > out/core.tag
fi

# Fetch magiskboot
if [[ ! -f "module/bin/magiskboot" ]]; then
    MAGISK_JSON=$(fetch_release "topjohnwu/Magisk" "$VERSION_MAGISKBOOT") || { echo "Error: cannot read release topjohnwu/Magisk $VERSION_MAGISKBOOT"; exit 1; }
    download_assets "$MAGISK_JSON" "Magisk*.apk" || exit 1

    APK=$(ls module/bin/Magisk*.apk | head -n 1)
    unzip -p "$APK" 'lib/arm64-v8a/libmagiskboot.so' > "module/bin/magiskboot"
    rm "$APK"
fi

# ---- 5. Stage, stamp module.prop, zip ----
rm -rf out/stage && mkdir -p out/stage
cp -a module/. out/stage/
sed -i "s|^version=.*|version=${FULL_VERSION}|; s|^versionCode=.*|versionCode=${VERSION_CODE}|; s|^updateJson=.*|updateJson=https://github.com/${SA_REPO}/releases/latest/download/update.json|" out/stage/module.prop

commit_hash=$(git rev-parse --short HEAD 2>/dev/null || echo "local")
ZIP="out/LeaferKP-Standalone-v${MODULE_VERSION}-kp${KP_VERSION}-${commit_hash}.zip"
rm -f "$ZIP"
(cd out/stage && zip -r "../../$ZIP" .)
# Sanity check: root managers read these entries from the zip root
for entry in module.prop customize.sh META-INF/com/google/android/update-binary META-INF/com/google/android/updater-script \
             bin/kpatch bin/kptools bin/kpimg bin/magiskboot webroot/index.html cli/leafer-kp system/bin/leafer-kp action.sh patch/bootloop.sh; do
    unzip -l "$ZIP" "$entry" >/dev/null 2>&1 || { echo "Error: $entry missing in $ZIP"; exit 1; }
done
cp "$ZIP" out/LeaferKP-Standalone.zip
rm -rf out/stage

# ---- Rescue zips: flashable from a custom recovery when the device cannot boot ----
build_rescue() { # <restore|unpatch>
    local mode="$1" name dir
    name="LeaferKP-Rescue-${mode^}"            # LeaferKP-Rescue-Restore / LeaferKP-Rescue-Unpatch
    dir="out/rescue-$mode"
    rm -rf "$dir" && mkdir -p "$dir/patch" "$dir/bin"
    cp -a rescue/META-INF "$dir/"
    echo "$mode" > "$dir/mode"
    cp module/patch/util_functions.sh "$dir/patch/"
    if [[ "$mode" == unpatch ]]; then
        cp module/patch/boot_unpatch.sh "$dir/patch/"
        cp module/bin/kptools module/bin/magiskboot "$dir/bin/"
    else
        rmdir "$dir/bin"
    fi
    (cd "$dir" && zip -qr -X "../$name.zip" .)
    for entry in META-INF/com/google/android/update-binary META-INF/com/google/android/updater-script mode patch/util_functions.sh; do
        unzip -l "out/$name.zip" "$entry" >/dev/null 2>&1 || { echo "Error: $entry missing in out/$name.zip"; exit 1; }
    done
    rm -rf "$dir"
}
build_rescue restore
build_rescue unpatch

# update.json: published next to the zip as a release asset, module.prop's updateJson points at it
cat > out/update.json <<JSON
{
  "versionCode": ${VERSION_CODE},
  "version": "${FULL_VERSION}",
  "zipUrl": "https://github.com/${SA_REPO}/releases/latest/download/LeaferKP-Standalone.zip",
  "changelog": "https://raw.githubusercontent.com/${SA_REPO}/main/CHANGELOG.md"
}
JSON
echo "Built $ZIP"
