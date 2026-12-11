MODID="leafer-kp-standalone"
MODDIR="/data/adb/modules/$MODID"
LKPDIR="/data/adb/leafer-kp"

ui_print "- Leafer KP Standalone"
ui_print "  A standalone implementation of Leafer KernelPatch"
ui_print "  for outside APatch environment."

# Conflict with APatch
if [ "$APATCH" ]; then
    abort "! APatch is unsupported (APatch already ships KernelPatch)"
fi

# We only support arm64
if [ "$ARCH" != "arm64" ]; then
    abort "! Only arm64 is supported"
fi

# Another module that also loads KPMs at boot
if [ -d "/data/adb/modules/KPatch-Next-014" ] && [ ! -f "/data/adb/modules/KPatch-Next-014/disable" ]; then
    ui_print "! KPatch-Next module detected and enabled."
    ui_print "! Disable/remove it, otherwise KPMs will be loaded twice."
fi

set_perm_recursive "$MODPATH/bin" 0 2000 0755 0755

mkdir -p "$LKPDIR"

# Keep the exclude list: Leafer data > legacy KPatch-Next > APatch
if [ ! -f "$LKPDIR/package_config" ]; then
    if [ -f "/data/adb/kp-next-014/package_config" ]; then
        cp "/data/adb/kp-next-014/package_config" "$LKPDIR/package_config"
        ui_print "- Imported exclude list from KPatch-Next"
    elif [ -f "/data/adb/ap/package_config" ]; then
        cp "/data/adb/ap/package_config" "$LKPDIR/package_config"
        ui_print "- Imported exclude list from APatch"
    fi
fi

# backup module.prop
cp "$MODPATH/module.prop" "$MODPATH/module.prop.bak"

# Hot update webui, patch scripts and binaries
mkdir -p "$MODDIR/webroot" "$MODDIR/bin" "$MODDIR/patch"
rm -rf "$MODDIR/webroot"/* "$MODDIR/bin"/* "$MODDIR/patch"/*
cp -Lrf "$MODPATH/webroot"/* "$MODDIR/webroot"
cp -Lrf "$MODPATH/bin"/* "$MODDIR/bin"
cp -Lrf "$MODPATH/patch"/* "$MODDIR/patch"
