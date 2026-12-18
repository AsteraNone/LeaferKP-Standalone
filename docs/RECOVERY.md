# Recovery

Patching a boot image always carries a risk. Prepare the way back **before** you patch.

## Before you patch

1. Keep a copy of your stock `boot.img` for this exact firmware (from the firmware package, or `dd if=/dev/block/by-name/boot_a of=/sdcard/boot_stock.img`) **somewhere that is not the phone** (PC / cloud).
2. Know how to reach fastboot or recovery on your device, and that you can flash `boot` from a PC.
3. On A/B devices, `leafer-kp patch --flash` writes the **current** slot only; the other slot still holds a bootable image.

## Automatic help

The module can restore the last working boot image by itself after repeated failed boots — see [`BOOTLOOP-PROTECTION.md`](./BOOTLOOP-PROTECTION.md). It only works when Android's userspace starts; for the cases below keep a PC copy (`leafer-kp bootloop export`).

## If the device does not boot (bootloop)

| Situation | What to do |
| --- | --- |
| Right after patching, custom recovery installed | Flash `LeaferKP-Rescue-Restore.zip` (or `-Unpatch.zip`) from the recovery: [`RESCUE-RECOVERY.md`](./RESCUE-RECOVERY.md). |
| Right after patching | Boot to fastboot and flash the stock image: `fastboot flash boot boot_stock.img` (A/B: `fastboot flash boot_a …`, or switch slot with `fastboot set_active other`). |
| After embedding a KPM (`pre-kernel-init`) | Same as above: embedded KPMs run very early; flash the stock image, then patch again **without** that KPM. |
| A KPM loaded at boot causes trouble | KPMs saved by the module load after the system started. Disable the module (recovery/adb: `touch /data/adb/modules/leafer-kp-standalone/disable`) or delete the file in `/data/adb/leafer-kp/kpm/`, then reboot. |

## Removing KernelPatch cleanly

```sh
su -c "leafer-kp unpatch"     # patch-free boot image is flashed (or WebUI > Patch > Unpatch)
su -c "leafer-kp reboot"
```
Then remove the module in your root manager. Its data (`/data/adb/leafer-kp`) is deleted on uninstall.

## Diagnosing

```sh
su -c "leafer-kp status"      # active? KernelPatch version? failed KPM loads?
su -c "leafer-kp log"         # what happened to each KPM at the last boot
```
A KPM that fails to load at boot is **kept** in `/data/adb/leafer-kp/kpm/` and listed as `FAILED` with the reason in the log.
