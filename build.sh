#!/bin/bash
# Builds the flashable module zip:  ./build.sh [clean]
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

MODULE_VERSION=$(get_ver "module-version")
KP_VERSION=$(get_ver "kernelpatch-version")
LEAFER_KP_REPO=$(get_ver "leafer-kp-repo")
VERSION_LEAFER_KP=$(get_ver "leafer-kp"); VERSION_LEAFER_KP="${VERSION_LEAFER_KP:-latest}"
VERSION_MAGISKBOOT=$(get_ver "magiskboot"); VERSION_MAGISKBOOT="${VERSION_MAGISKBOOT:-latest}"

# Build WebUI
(
    cd webui || exit 1
    pnpm install --frozen-lockfile && pnpm build
) || { echo "Error: WebUI build failed"; exit 1; }

download_assets() {
    local repo="$1"
    local tag="$2"
    shift 2
    local patterns=("$@")

    local url="https://api.github.com/repos/$repo/releases"
    if [[ "$tag" == "latest" ]]; then
        url="$url/latest"
    else
        url="$url/tags/$tag"
    fi

    local auth=()
    [[ -n "$GITHUB_TOKEN" ]] && auth=(-H "Authorization: Bearer $GITHUB_TOKEN")
    local release_json
    release_json=$(curl -fsS "${auth[@]}" "$url") || { echo "Error: cannot read release $repo $tag"; return 1; }

    for pattern in "${patterns[@]}"; do
        local regex="${pattern//\*/.*}"
        local asset_data
        asset_data=$(echo "$release_json" | jq -r ".assets[] | select(.name | test(\"$regex\")) | .name + \"\t\" + .browser_download_url" | head -n 1)
        if [[ -z "$asset_data" ]]; then
            echo "Error: Could not find asset matching $pattern in $repo $tag"
            return 1
        fi
        local asset_name download_url
        asset_name=$(echo "$asset_data" | cut -f1)
        download_url=$(echo "$asset_data" | cut -f2)
        echo "Downloading $asset_name from $download_url"
        curl -fL "$download_url" -o "module/bin/$asset_name" || return 1
    done
}

# Fetch Leafer KernelPatch binaries (kpatch, kpimg, kptools)
if [[ ! -f "module/bin/kpatch" || ! -f "module/bin/kpimg" || ! -f "module/bin/kptools" ]]; then
    download_assets "$LEAFER_KP_REPO" "$VERSION_LEAFER_KP" "kpatch-android" "kpimg-linux" "kptools-android" || exit 1

    mv module/bin/kpatch-android module/bin/kpatch
    mv module/bin/kptools-android module/bin/kptools
    mv module/bin/kpimg-linux module/bin/kpimg
fi

# Fetch magiskboot
if [[ ! -f "module/bin/magiskboot" ]]; then
    download_assets "topjohnwu/Magisk" "$VERSION_MAGISKBOOT" "Magisk*.apk" || exit 1

    APK=$(ls module/bin/Magisk*.apk | head -n 1)
    unzip -p "$APK" 'lib/arm64-v8a/libmagiskboot.so' > "module/bin/magiskboot"
    rm "$APK"
fi

# Stage the module and stamp version info from version.properties into module.prop
rm -rf out/stage && mkdir -p out/stage
cp -a module/. out/stage/
IFS=. read -r V_MAJOR V_MINOR V_PATCH <<< "$MODULE_VERSION"
VERSION_CODE=$(( ${V_MAJOR:-0} * 10000 + ${V_MINOR:-0} * 100 + ${V_PATCH:-0} ))
sed -i "s|^version=.*|version=v${MODULE_VERSION}-kp${KP_VERSION}|; s|^versionCode=.*|versionCode=${VERSION_CODE}|" out/stage/module.prop

commit_hash=$(git rev-parse --short HEAD 2>/dev/null || echo "local")
ZIP="out/LeaferKP-Standalone-v${MODULE_VERSION}-kp${KP_VERSION}-${commit_hash}.zip"
rm -f "$ZIP"
(cd out/stage && zip -r "../../$ZIP" .)
# Sanity check: root managers read these entries from the zip root
for entry in module.prop customize.sh META-INF/com/google/android/update-binary META-INF/com/google/android/updater-script \
             bin/kpatch bin/kptools bin/kpimg bin/magiskboot webroot/index.html; do
    unzip -l "$ZIP" "$entry" >/dev/null 2>&1 || { echo "Error: $entry missing in $ZIP"; exit 1; }
done
cp "$ZIP" out/LeaferKP-Standalone.zip
rm -rf out/stage
echo "Built $ZIP"
