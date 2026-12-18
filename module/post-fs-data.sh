#!/system/bin/sh

MODDIR=${0%/*}
SERVICE_D="/data/adb/service.d"
STATUS_SH="$SERVICE_D/leafer-kp.sh"

# Bootloop protection: count this boot attempt (may quarantine KPMs / restore the known-good boot image)
if [ -f "$MODDIR/patch/bootloop.sh" ]; then
    ( BL_MODDIR="$MODDIR"; . "$MODDIR/patch/bootloop.sh"; bl_early ) 2>/dev/null
fi

mkdir -p "$SERVICE_D"
cp "$MODDIR/status.sh" "$STATUS_SH"
chmod 755 "$STATUS_SH"
