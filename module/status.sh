#!/bin/sh

MODDIR="/data/adb/modules/leafer-kp-standalone"
KPNDIR="/data/adb/leafer-kp"
PATH="$MODDIR/bin:$PATH"

PROP_FILE="$MODDIR/module.prop"
PROP_BAK="$PROP_FILE.bak"

set_prop() {
    local prop="$1"
    local value="$2"
    local file="$3"

    # No sed replacement here: the value is free text ("/" or "&" in it would break sed and empty the file).
    { grep -v "^$prop=" "$file"; printf '%s=%s\n' "$prop" "$value"; } > "$file.tmp"
    grep -q "^id=" "$file.tmp" && cat "$file.tmp" > "$file" # never replace module.prop with a broken copy
    rm -f "$file.tmp"
}

restore_prop_if_needed() {
    grep -q "^id=" "$PROP_FILE" && return
    [ -f "$PROP_BAK" ] && cat "$PROP_BAK" > "$PROP_FILE"
}

# self cleanup if module removed improperly
if [ ! -d "$MODDIR" ]; then
    rm -f "$(realpath "$0")"
    exit 0
fi

active="Status: active 😊"
inactive="Status: inactive 😕"
info="info: kernel not patched yet ❌"
string="$inactive | $info"

until [ "$(getprop sys.boot_completed)" = "1" ]; do
    sleep 1
done

if [ -n "$(kpatch hello)" ]; then
    KPM_COUNT="$(kpatch kpm num 2>/dev/null || echo 0)"
    [ -z "$KPM_COUNT" ] && KPM_COUNT=0

    REHOOK_MODE="$(kpatch rehook_status 2>/dev/null | awk '{print $NF}')"
    [ -z "$REHOOK_MODE" ] && REHOOK_MODE="enabled"

    string="$active | kpmodule: $KPM_COUNT 💉 | rehook: $REHOOK_MODE 🪝"
fi

EVENT="$(cat "$KPNDIR/bootloop/last-event" 2>/dev/null)"
[ -n "$EVENT" ] && string="$string | ⚠ $EVENT"

restore_prop_if_needed

set_prop "description" "$string" "$PROP_FILE"
