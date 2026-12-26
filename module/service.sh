#!/bin/sh

MODDIR=${0%/*}
KPNDIR="/data/adb/leafer-kp"
PATH="$MODDIR/bin:$PATH"
CONFIG="$KPNDIR/package_config"
REHOOK="$(cat $KPNDIR/rehook 2>/dev/null)"

# Bootloop protection: confirm the boot (runs in the background, independent of KernelPatch)
if [ -f "$MODDIR/patch/bootloop.sh" ]; then
    ( BL_MODDIR="$MODDIR"; . "$MODDIR/patch/bootloop.sh"; bl_mark_good ) >/dev/null 2>&1 &
fi

if [ -z "$(kpatch hello)" ]; then
    touch "$MODDIR/unresolved"
    exit 0
fi
rm -f "$MODDIR/unresolved"

# Boot log: a KPM that fails to load is KEPT (a temporary failure must not cost the user the file)
mkdir -p "$KPNDIR"
LOG="$KPNDIR/boot.log"
: > "$LOG"
log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }

for kpm in $KPNDIR/kpm/*.kpm; do
    [ -s "$kpm" ] || continue
    if [ -e "${kpm%.kpm}.disabled" ]; then
        log "OFF    $kpm: disabled by the user"
        continue
    fi
    name="$(kptools -l -M "$kpm" 2>/dev/null | sed -n 's/^name=//p' | head -n 1)"
    if [ -n "$name" ] && kpatch kpm list 2>/dev/null | grep -qxF "$name"; then
        log "SKIP   $kpm: $name is already loaded (embedded in the boot image?)"
        continue
    fi
    args="$(cat "${kpm%.kpm}.args" 2>/dev/null)" # saved by "leafer-kp kpm load --args"
    if out="$(kpatch kpm load "$kpm" ${args:+"$args"} 2>&1)"; then
        log "OK     $kpm"
    else
        log "FAILED $kpm: $out"
    fi
done

if [ -n "$REHOOK" ]; then
    if [ "$REHOOK" = "enable" ] || [ "$REHOOK" = "disable" ]; then
        kpatch rehook $REHOOK
    else
        rm -f "$KPNDIR/rehook"
    fi
fi

until [ "$(getprop sys.boot_completed)" = "1" ]; do
    sleep 1
done

[ -f "$CONFIG" ] || exit 0

tail -n +2 "$CONFIG" | while IFS=, read -r pkg exclude allow uid rest || [ -n "$pkg" ]; do
    if [ "$exclude" = "1" ]; then
        # priotize uid if exists
        APPID=$(grep "^$pkg $uid" /data/system/packages.list | cut -d' ' -f2)
        # fallback to package name based
        [ -z "$APPID" ] && APPID=$(grep "^$pkg " /data/system/packages.list | cut -d' ' -f2)
        [ -n "$APPID" ] && kpatch exclude_set "$APPID" 1
    fi
done
