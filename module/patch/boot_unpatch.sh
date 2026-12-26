#!/system/bin/sh
#######################################################################################
# Leafer KP Standalone Boot Image Unpatcher (based on APatch boot_unpatch.sh)
# Imported from https://github.com/bmax121/APatch/blob/main/app/src/main/assets/boot_unpatch.sh
#######################################################################################

MODPATH=${0%/*}
ARCH=$(getprop ro.product.cpu.abi)

# Load utility functions
. "$MODPATH/util_functions.sh"

BOOTIMAGE=$1

[ -e "$BOOTIMAGE" ] || { echo "- $BOOTIMAGE does not exist!"; exit 1; }

echo "- Target image: $BOOTIMAGE"

  # Check for dependencies
command -v magiskboot >/dev/null 2>&1 || { echo "- Command magiskboot not found!"; exit 1; }
command -v kptools >/dev/null 2>&1 || { echo "- Command kptools not found!"; exit 1; }

if [ ! -f kernel ]; then
echo "- Unpacking boot image"
magiskboot unpack "$BOOTIMAGE" >/dev/null 2>&1
rc=$?
  if [ $rc -ne 0 ]; then
    >&2 echo "! Unpack error: $rc"
    exit 1
  fi
fi

if ! kptools -i kernel -l | grep -q "patched=false"; then
  echo "- kernel has been patched "
  rm -f new-boot.img # a leftover from an earlier run (possibly a PATCHED image) must never be flashed
  mv kernel kernel.ori
  echo "- Unpatching kernel"
  kptools -u --image kernel.ori --out kernel
  rc=$?
  if [ $rc -ne 0 ]; then
    >&2 echo "! Unpatch error: $rc"
    exit 1
  fi
  echo "- Repacking boot image"
  magiskboot repack "$BOOTIMAGE" >/dev/null 2>&1
  rc=$?
  if [ $rc -ne 0 ]; then
    >&2 echo "! Repack error: $rc"
    exit 1
  fi
else
  echo "- no need unpatch"
  exit 1
fi

[ -f "new-boot.img" ] || { >&2 echo "! No image was produced"; exit 1; }

# (LEAFER_RESCUE_BOOTDEV is the test hook of the rescue zip)
if [ -b "$BOOTIMAGE" ] || [ -c "$BOOTIMAGE" ] || [ -n "$LEAFER_RESCUE_BOOTDEV" ]; then
  echo "- Flashing boot image"
  if [ -f "$MODPATH/bootloop.sh" ]; then
    . "$MODPATH/bootloop.sh"
    bl_prepatch "$BOOTIMAGE" || >&2 echo "! Warning: could not back up the current boot image ($BL_ERR)"
  fi
  flash_image new-boot.img "$BOOTIMAGE"
  rc=$?
  if [ $rc -ne 0 ]; then
    >&2 echo "! Flash error: $rc"
    [ $rc -eq 3 ] && >&2 echo "! The boot partition may be half written: DO NOT reboot. Flash again, or restore your stock boot image."
    save_image_to_storage "new-boot.img" unpatched
    exit 1
  fi
  echo "- Flash successful"
else
  # an image file (--image): leave it as it is and save the result next to the other images
  save_image_to_storage "new-boot.img" unpatched || exit 1
fi

# Reset any error code
true
