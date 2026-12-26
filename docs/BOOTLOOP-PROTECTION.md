# Bootloop protection

Leafer KP Standalone keeps a copy of the last boot image that **booted fine** and, if the device keeps failing to finish
booting, puts it back. It is on by default and can be switched off in *Settings → Bootloop protection* or with
`leafer-kp bootloop disable`.

## What it does

1. **Known-good image.** About a minute after every completed boot, the module saves the boot partition of the running slot to
   `/data/adb/leafer-kp/bootloop/good.img` (with a SHA-256 and the firmware fingerprint). It is also refreshed right before the
   module flashes a new image, so the image you were running *before* a patch is always kept. Only one copy is stored
   (about the size of your boot partition, e.g. 64–100 MB). If there is not enough free storage, the copy is skipped and
   logged — nothing else is affected.
2. **Counting failed boots.** Every boot attempt increments a counter early in boot; a boot that stays up for 60 s after
   `sys.boot_completed` resets it to 0.
3. **Step 1 — after the 2nd failed attempt (`soft_after`)**: KPMs saved by the module (`/data/adb/leafer-kp/kpm/*.kpm`) and the
   rehook setting are moved to *quarantine*, so a bad KPM cannot keep the loop going. Nothing is deleted:
   `leafer-kp bootloop unquarantine` moves them back.
4. **Step 2 — after the 3rd failed attempt (`restore_after`)**: the known-good boot image is flashed back and the device
   reboots. Safety rules — the restore is **refused** (and the reason is shown) when:
   - the saved image is damaged (checksum mismatch), or
   - it belongs to another A/B slot than the one running, or
   - the firmware changed since it was saved (a system update would make the old kernel a downgrade), or
   - it does not fit the partition.

   It runs **once per loop**: if the device still does not boot afterwards, the module stops and tells you to flash the stock boot
   image from fastboot, instead of rewriting the partition on every attempt. The result is written as a notice
   (visible in `leafer-kp status`, the WebUI row and the module description) until you run `leafer-kp bootloop ack`.

## What it cannot do (please read)

- **It cannot help when the kernel never reaches userspace** (kernel panic, instant reset, stuck at the logo before Android
  starts): in that case no script of the module runs at all. For that case:
  - flash one of the **rescue zips from a custom recovery** (`LeaferKP-Rescue-Restore.zip` / `-Unpatch.zip`, see [`RESCUE-RECOVERY.md`](./RESCUE-RECOVERY.md));
  - keep your stock `boot.img` on a PC (see [`RECOVERY.md`](./RECOVERY.md));
  - copy the known-good image to your PC with `su -c "leafer-kp bootloop export"` and flash it from fastboot if needed.
- Your root manager has its own safe mode / bootloop handling and may disable modules after a number of failed boots — possibly
  before step 2 would run. If automatic restore never triggers on your setup, lower the threshold:
  `leafer-kp bootloop config restore_after 2`. The lowest value is 2: with 1, every normal boot would count as a bootloop.
- Failed boots are counted from "the previous boot did not stay up for a minute", so a boot that crashes later than that
  is not recognised as a bootloop.
- The saved image lives in `/data`. It is removed when the module is uninstalled.

## Commands

```sh
su -c "leafer-kp bootloop"                      # status
su -c "leafer-kp bootloop snapshot"             # save the running boot image now
su -c "leafer-kp bootloop restore"              # flash the saved image back (asks; -y to skip, --force ignores the slot/firmware checks)
su -c "leafer-kp bootloop export [file]"        # copy it out (default: /sdcard/Download) to keep it on a PC
su -c "leafer-kp bootloop config soft_after 2"  # 2–9 (default 2)
su -c "leafer-kp bootloop config restore_after 3"
su -c "leafer-kp bootloop unquarantine"         # put quarantined KPMs / rehook setting back
su -c "leafer-kp bootloop log"                  # what happened and when
su -c "leafer-kp bootloop enable | disable | purge | ack"
```

## Typical flow

1. You patch with a new KPM embedded → the working boot image is saved first, then the new one is flashed.
2. The phone bootloops in userspace → attempt 2: KPMs are quarantined; attempt 3: the previous image is restored and the
   phone reboots into the old, working state.
3. You open the module: the notice explains what happened; the log (`leafer-kp bootloop log`) has details.
