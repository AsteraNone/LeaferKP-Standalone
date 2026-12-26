#!/system/bin/sh
#######################################################################################
# Bootloop protection for Leafer KP Standalone
#
# Sourced by post-fs-data.sh, service.sh, patch/boot_patch.sh, patch/boot_unpatch.sh and
# cli/leafer-kp. Needs patch/util_functions.sh (find_block, flash_image, ...).
#
# What it does
#   * Keeps ONE "known-good" copy of the boot partition: the image that was running when a
#     boot completed and stayed up for a while. It is refreshed after every confirmed boot and
#     right before the module flashes a new boot image.
#   * Counts boot attempts that were NOT followed by a confirmed boot.
#       - soft_after    (default 2): KPMs saved by the module and the rehook setting are moved to
#                       quarantine, so a bad KPM can no longer keep the loop going.
#       - restore_after (default 3): the known-good boot image is flashed back and the device
#                       reboots. Only once per loop, and only if it is safe (see bl_restore).
#
# What it can NOT do: help when the kernel panics / resets before userspace starts. In that case
# no script of the module runs at all; see docs/RECOVERY.md (fastboot) and `leafer-kp bootloop export`.
#######################################################################################

BL_MODDIR="${BL_MODDIR:-${MODDIR:-/data/adb/modules/leafer-kp-standalone}}"
BL_LKP="${LEAFER_KP_DATA:-/data/adb/leafer-kp}"
BL_DIR="$BL_LKP/bootloop"
BL_STABLE="${LEAFER_BL_STABLE:-60}"
BL_ERR=""

command -v find_block >/dev/null 2>&1 || . "$BL_MODDIR/patch/util_functions.sh"

# ------------------------------------------------------------------ helpers
bl_log() {
    mkdir -p "$BL_DIR"
    echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$BL_DIR/bootloop.log"
    # keep the log small
    if [ "$(wc -c < "$BL_DIR/bootloop.log" 2>/dev/null || echo 0)" -gt 65536 ]; then
        tail -n 200 "$BL_DIR/bootloop.log" > "$BL_DIR/bootloop.log.tmp" && mv -f "$BL_DIR/bootloop.log.tmp" "$BL_DIR/bootloop.log"
    fi
}

bl_event() { mkdir -p "$BL_DIR"; echo "$(date '+%Y-%m-%d %H:%M') $*" > "$BL_DIR/last-event"; }

bl_enabled() { [ ! -f "$BL_DIR/disabled" ]; }

bl_conf() { # <key> <default>
    _v="$(sed -n "s/^$1=//p" "$BL_DIR/config" 2>/dev/null | tail -n 1)"
    case "$_v" in ""|*[!0-9]*) echo "$2" ;; *) echo "$_v" ;; esac
}

# Thresholds. Below 2 a single normal boot would already count as a bootloop.
bl_min2() { if [ "$1" -lt 2 ]; then echo 2; else echo "$1"; fi; }
bl_soft_after() { bl_min2 "$(bl_conf soft_after 2)"; }
bl_restore_after() { bl_min2 "$(bl_conf restore_after 3)"; }

bl_set_conf() { # <key> <number>
    mkdir -p "$BL_DIR"
    { grep -v "^$1=" "$BL_DIR/config" 2>/dev/null; echo "$1=$2"; } > "$BL_DIR/config.tmp" && mv -f "$BL_DIR/config.tmp" "$BL_DIR/config"
}

bl_meta() { sed -n "s/^$1=//p" "$BL_DIR/good.meta" 2>/dev/null | head -n 1; }

bl_sha() { sha256sum "$1" 2>/dev/null | cut -d' ' -f1; }

bl_size() { blockdev --getsize64 "$1" 2>/dev/null || wc -c < "$1" 2>/dev/null; }

bl_count() { _c="$(cat "$BL_DIR/count" 2>/dev/null)"; case "$_c" in ""|*[!0-9]*) _c=0 ;; esac; echo "$_c"; }

# Only called from post-fs-data, which BLOCKS init: "setprop" (and the system "reboot", which uses it) waits for
# init while init waits for this script (Magisk documents this deadlock). So reboot through the kernel instead.
bl_reboot() {
    sync
    for _bb in /data/adb/ksu/bin/busybox /data/adb/magisk/busybox /data/adb/ap/bin/busybox; do
        [ -x "$_bb" ] && "$_bb" reboot -f
    done
    echo b > /proc/sysrq-trigger 2>/dev/null
    sleep 5
    setprop sys.powerctl reboot & # last resort, in the background so that it cannot block us
}

# Sets BL_SLOT (empty on non-A/B) and BL_DEV (the boot partition of the running slot).
bl_boot_device() {
    BL_SLOT=""; BL_DEV=""
    if [ -n "$LEAFER_BL_BOOTDEV" ]; then # test hook
        BL_DEV="$LEAFER_BL_BOOTDEV"; BL_SLOT="$LEAFER_BL_SLOT"; return 0
    fi
    # util_functions communicate through the globals SLOT / BOOTIMAGE: keep the caller's values intact
    _o_slot="$SLOT"; _o_bi="$BOOTIMAGE"
    SLOT=""; BOOTIMAGE=""
    get_current_slot >/dev/null 2>&1
    find_boot_image >/dev/null 2>&1
    BL_SLOT="$SLOT"; BL_DEV="$BOOTIMAGE"
    SLOT="$_o_slot"; BOOTIMAGE="$_o_bi"
    [ -n "$BL_DEV" ] && [ -e "$BL_DEV" ]
}

# ------------------------------------------------------------------ known-good snapshot
# Copies the boot partition of the running slot to good.img if it changed. Returns 0 when
# the saved image is up to date afterwards.
bl_snapshot() {
    bl_boot_device || { bl_log "snapshot: boot partition not found"; BL_ERR="boot partition not found"; return 1; }
    mkdir -p "$BL_DIR"
    _size="$(bl_size "$BL_DEV")"
    case "$_size" in ""|*[!0-9]*|0) bl_log "snapshot: cannot read the size of $BL_DEV"; BL_ERR="cannot read the boot partition"; return 1 ;; esac
    _cur="$(bl_sha "$BL_DEV")"
    [ -n "$_cur" ] || { bl_log "snapshot: cannot read $BL_DEV"; BL_ERR="cannot read the boot partition"; return 1; }

    if [ -f "$BL_DIR/good.img" ] && [ "$(bl_meta sha256)" = "$_cur" ] && [ "$(bl_meta slot)" = "${BL_SLOT:-none}" ]; then
        return 0
    fi

    # the old copy stays until the new one is complete -> room for both is needed
    _need=$((_size / 1024 + 51200))
    _free="$(df -k "$BL_DIR" 2>/dev/null | tail -n 1 | awk '{print $(NF-2)}')"
    case "$_free" in ""|*[!0-9]*) ;; *)
        if [ "$_free" -lt "$_need" ]; then
            bl_log "snapshot skipped: ${_free}K free, ${_need}K needed"
            BL_ERR="not enough free storage (${_need}K needed)"
            return 2
        fi ;;
    esac

    rm -f "$BL_DIR/good.img.new"
    dd if="$BL_DEV" of="$BL_DIR/good.img.new" bs=1048576 iflag=fullblock 2>/dev/null
    sync
    if [ "$(bl_sha "$BL_DIR/good.img.new")" != "$_cur" ]; then
        rm -f "$BL_DIR/good.img.new"
        bl_log "snapshot: copy verification failed"
        BL_ERR="copy verification failed"
        return 1
    fi
    mv -f "$BL_DIR/good.img.new" "$BL_DIR/good.img"
    {
        echo "slot=${BL_SLOT:-none}"
        echo "device=$BL_DEV"
        echo "size=$_size"
        echo "sha256=$_cur"
        echo "fingerprint=$(getprop ro.build.fingerprint)"
        echo "kernel=$(uname -r)"
        echo "time=$(date +%s)"
    } > "$BL_DIR/good.meta.tmp" && mv -f "$BL_DIR/good.meta.tmp" "$BL_DIR/good.meta"
    bl_log "snapshot: saved known-good boot image (slot ${BL_SLOT:-none}, $((_size / 1048576)) MB)"
    return 0
}

# Called right before the module flashes a boot image: <target device>. Only the running
# slot is backed up (a different target, e.g. the next A/B slot, has not booted).
bl_prepatch() {
    bl_enabled || return 0
    bl_boot_device || return 0
    [ "$(readlink -f "$1" 2>/dev/null)" = "$(readlink -f "$BL_DEV" 2>/dev/null)" ] || return 0
    echo "- Bootloop protection: backing up the current boot image"
    bl_snapshot
}

# ------------------------------------------------------------------ restore
# Flashes good.img back. Refuses (returns 1, reason in BL_ERR) unless it is safe:
#   checksum OK, same A/B slot, same firmware fingerprint (no system update in between),
#   fits the partition. `force` skips the slot / firmware checks (manual use only).
bl_restore() { # [force]
    _force="$1"
    [ -f "$BL_DIR/good.img" ] && [ -f "$BL_DIR/good.meta" ] || { BL_ERR="no known-good boot image has been saved yet"; return 1; }
    [ "$(bl_sha "$BL_DIR/good.img")" = "$(bl_meta sha256)" ] || { BL_ERR="the saved image is damaged (checksum mismatch)"; return 1; }
    bl_boot_device || { BL_ERR="boot partition not found"; return 1; }
    if [ "$_force" != "force" ]; then
        [ "$(bl_meta slot)" = "${BL_SLOT:-none}" ] || { BL_ERR="the saved image is from slot $(bl_meta slot), the device runs ${BL_SLOT:-none}"; return 1; }
        [ "$(bl_meta fingerprint)" = "$(getprop ro.build.fingerprint)" ] || { BL_ERR="the firmware changed since the image was saved (system update?)"; return 1; }
    fi
    _isz="$(bl_meta size)"; _dsz="$(bl_size "$BL_DEV")"
    case "$_isz$_dsz" in *[!0-9]*|"") BL_ERR="cannot read sizes"; return 1 ;; esac
    [ "$_isz" -le "$_dsz" ] || { BL_ERR="the saved image is larger than the partition"; return 1; }

    _try=0
    while [ "$_try" -lt 2 ]; do
        flash_image "$BL_DIR/good.img" "$BL_DEV"; _rc=$?
        case "$_rc" in
            0) sync; [ "$(bl_sha "$BL_DEV")" = "$(bl_meta sha256)" ] && return 0 ;;
            3) ;; # write error: the partition may be half written, try once more
            *) BL_ERR="flashing failed (code $_rc)"; return 1 ;;
        esac
        _try=$((_try + 1))
    done
    BL_ERR="writing or verifying the boot partition failed - flash the stock boot image from fastboot before rebooting"
    return 1
}

# ------------------------------------------------------------------ quarantine
bl_quarantine() { # prints how many items were moved
    _n=0
    mkdir -p "$BL_DIR/quarantine/kpm"
    for _f in "$BL_LKP"/kpm/*.kpm; do
        [ -f "$_f" ] || continue
        mv -f "$_f" "$BL_DIR/quarantine/kpm/" && _n=$((_n + 1))
    done
    if [ -f "$BL_LKP/rehook" ]; then
        mv -f "$BL_LKP/rehook" "$BL_DIR/quarantine/rehook" && _n=$((_n + 1))
    fi
    [ "$_n" -gt 0 ] && bl_log "quarantine: moved $_n item(s) (KPMs / rehook setting)"
    echo "$_n"
}

bl_unquarantine() { # prints how many items were moved back
    _n=0
    mkdir -p "$BL_LKP/kpm"
    for _f in "$BL_DIR"/quarantine/kpm/*.kpm; do
        [ -f "$_f" ] || continue
        mv -f "$_f" "$BL_LKP/kpm/" && _n=$((_n + 1))
    done
    if [ -f "$BL_DIR/quarantine/rehook" ]; then
        mv -f "$BL_DIR/quarantine/rehook" "$BL_LKP/rehook" && _n=$((_n + 1))
    fi
    [ "$_n" -gt 0 ] && bl_log "quarantine: restored $_n item(s)"
    echo "$_n"
}

bl_quarantined() { # how many items are waiting in quarantine
    _n=0
    for _f in "$BL_DIR"/quarantine/kpm/*.kpm "$BL_DIR/quarantine/rehook"; do [ -f "$_f" ] && _n=$((_n + 1)); done
    echo "$_n"
}

# ------------------------------------------------------------------ boot hooks
# post-fs-data.sh: one more boot attempt has started.
bl_early() {
    bl_enabled || return 0
    mkdir -p "$BL_DIR"
    _n=$(($(bl_count) + 1))
    echo "$_n" > "$BL_DIR/count"; sync
    _soft="$(bl_soft_after)"; _rest="$(bl_restore_after)"
    [ "$_n" -ge "$_soft" ] || [ "$_n" -ge "$_rest" ] || return 0

    bl_log "boot attempt #$_n: the previous boot never reached a confirmed state (suspected bootloop)"
    if [ "$_n" -ge "$_soft" ]; then
        _q="$(bl_quarantine)"
        [ "$_q" -gt 0 ] && bl_event "bootloop suspected: KPMs / rehook moved to quarantine"
    fi

    [ "$_n" -ge "$_rest" ] || return 0
    if [ -f "$BL_DIR/restored" ]; then
        bl_log "restore already tried during this loop - not repeating. Flash the stock boot image from fastboot."
        bl_event "bootloop continues after restoring: flash the stock boot image from fastboot"
        return 0
    fi
    if bl_restore; then
        touch "$BL_DIR/restored"
        echo 0 > "$BL_DIR/count"
        bl_log "restore: known-good boot image flashed back, rebooting"
        bl_event "bootloop detected: the last known-good boot image was restored"
        bl_reboot
    else
        bl_log "restore refused: $BL_ERR"
        bl_event "bootloop detected but no automatic restore: $BL_ERR"
    fi
}

# service.sh (run in the background): the boot completed; once it stayed up for BL_STABLE seconds
# it is confirmed good.
bl_mark_good() {
    bl_enabled || return 0
    until [ "$(getprop sys.boot_completed)" = "1" ]; do sleep 2; done
    sleep "$BL_STABLE"
    mkdir -p "$BL_DIR"
    echo 0 > "$BL_DIR/count"
    rm -f "$BL_DIR/restored"
    if bl_snapshot; then
        bl_log "boot confirmed good"
    else
        bl_log "boot confirmed good (known-good image not updated: $BL_ERR)"
    fi
}
