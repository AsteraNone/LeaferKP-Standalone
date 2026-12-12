#!/bin/sh
# Action button (Magisk / KernelSU "Action"): works WITHOUT any WebUI.
# It prints the status summary. If a WebUI host app is installed, it is opened as well.

MODDIR="${0%/*}"
MODID="leafer-kp-standalone"

sh "$MODDIR/cli/leafer-kp" status

echo
echo "- No WebUI? Everything is available in a terminal:"
echo "    su -c leafer-kp          (menu)"
echo "    su -c 'leafer-kp help'   (all commands)"

if pm path io.github.a13e300.ksuwebui >/dev/null 2>&1; then
    echo
    echo "- Launching WebUI in KSUWebUIStandalone..."
    am start -n "io.github.a13e300.ksuwebui/.WebUIActivity" -e id "$MODID" >/dev/null 2>&1
fi
