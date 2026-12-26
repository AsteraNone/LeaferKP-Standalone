#!/system/bin/sh
#######################################################################################
# Leafer KP Standalone Boot Image Patcher (based on APatch boot_patch.sh)
# Imported from https://github.com/bmax121/APatch/blob/main/app/src/main/assets/boot_patch.sh
#######################################################################################
#
# Usage: boot_patch.sh <superkey> <bootimage> [ARGS_PASS_TO_KPTOOLS]
#
# This script should be placed in a directory with the following files:
#
# File name          Type          Description
#
# boot_patch.sh      script        A script to patch boot image for APatch.
#                  (this file)      The script will use files in its same
#                                  directory to complete the patching process.
# bootimg            binary        The target boot image
# kpimg              binary        KernelPatch core Image
# kptools            executable    The KernelPatch tools binary to inject kpimg to kernel Image
# magiskboot         executable    Magisk tool to unpack boot.img.
#
#######################################################################################

MODPATH=${0%/*}
ARCH=$(getprop ro.product.cpu.abi)

# Load utility functions
. "$MODPATH/util_functions.sh"

BOOTIMAGE=$1
FLASH_TO_DEVICE=$2
shift 2

[ -e "$BOOTIMAGE" ] || { >&2 echo "! $BOOTIMAGE does not exist"; exit 1; }

# Check for dependencies
command -v magiskboot >/dev/null 2>&1 || { >&2 echo "! Command magiskboot not found"; exit 1; }
command -v kptools >/dev/null 2>&1 || { >&2 echo "! Command kptools not found"; exit 1; }

if [ ! -f kernel ]; then
echo "- Unpacking boot image"
magiskboot unpack "$BOOTIMAGE" >/dev/null 2>&1
  rc=$?
  if [ $rc -ne 0 ]; then
    >&2 echo "! Unpack error: $rc"
    exit 1
  fi
fi

KCONFIG="$(kptools -i kernel -f 2>/dev/null)"

if echo "$KCONFIG" | grep -q "CONFIG_KPM=y"; then
	echo "! Patcher has Aborted."
	echo "! Detected built-in KPM (CONFIG_KPM=y)."
	echo "! Leafer KernelPatch 0.14 is not compatible alongside built-in KPM."
	exit 1
fi

if echo "$KCONFIG" | grep -q "^CONFIG_"; then
	if ! echo "$KCONFIG" | grep -q "CONFIG_KALLSYMS_ALL=y"; then
		echo "! Patcher has Aborted."
		echo "! Leafer KernelPatch 0.14 requires CONFIG_KALLSYMS_ALL to be Enabled."
		echo "! But your kernel seems NOT enabled it."
		exit 1
	fi
else
	echo "! Warning: this kernel embeds no config (no CONFIG_IKCONFIG)."
	echo "! Cannot verify CONFIG_KALLSYMS_ALL / CONFIG_KPM; continuing anyway."
fi

if kptools -i kernel -l | grep -q "patched=false"; then
	echo "- Backing boot.img "
  cp "$BOOTIMAGE" "ori.img" >/dev/null 2>&1
fi

mv kernel kernel.ori

echo "- Patching kernel"

set -x
kptools -p -i kernel.ori -k kpimg -o kernel "$@"
patch_rc=$?
set +x

if [ $patch_rc -ne 0 ]; then
  >&2 echo "! Patch kernel error: $patch_rc"
  exit 1
fi

echo "- Repacking boot image"
magiskboot repack "$BOOTIMAGE" >/dev/null 2>&1

rc=$?
  if [ $rc -ne 0 ]; then
  >&2 echo "! Repack error: $rc"
  exit 1
fi

if [ "$FLASH_TO_DEVICE" = "true" ]; then
  # flash: only to a real block/char device, and only when the repacked image exists
  if { [ -b "$BOOTIMAGE" ] || [ -c "$BOOTIMAGE" ]; } && [ -f "new-boot.img" ]; then
    # Bootloop protection: keep the currently running (working) boot image
    if [ -f "$MODPATH/bootloop.sh" ]; then
      . "$MODPATH/bootloop.sh"
      bl_prepatch "$BOOTIMAGE" || >&2 echo "! Warning: could not back up the current boot image ($BL_ERR)"
    fi
    echo "- Flashing new boot image"
    flash_image new-boot.img "$BOOTIMAGE"
    rc=$?
    if [ $rc -ne 0 ]; then
      >&2 echo "! Flash error: $rc"
      [ $rc -eq 3 ] && >&2 echo "! The boot partition may be half written: DO NOT reboot. Flash again, or restore your stock boot image."
      save_image_to_storage "new-boot.img"
      exit 1
    fi
    echo "- Successfully Flashed!"
  else
    >&2 echo "! $BOOTIMAGE is not a block device (or no image was produced): not flashing."
    [ -f "new-boot.img" ] && save_image_to_storage "new-boot.img"
    exit 1
  fi
else
  save_image_to_storage "new-boot.img" || exit 1
  echo "- Successfully Patched!"
fi
