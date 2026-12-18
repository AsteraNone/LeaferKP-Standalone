# Rescue from a custom recovery

Bootloop protection (see [`BOOTLOOP-PROTECTION.md`](./BOOTLOOP-PROTECTION.md)) runs inside Android, so it cannot help when the
kernel dies before Android starts. For that case every release ships **two zips that you flash from a custom recovery**
(TWRP, OrangeFox, PBRP, SHRP, …). Boot to recovery, *Install* → pick the zip → reboot.

| Zip | What it does | Needs |
| --- | --- | --- |
| `LeaferKP-Rescue-Restore.zip` | Flashes back the **known-good boot image** saved by bootloop protection (the last image that booted fine). KernelPatch stays in place if the saved image had it. | `/data` readable in the recovery |
| `LeaferKP-Rescue-Unpatch.zip` | **Removes KernelPatch** from the boot image that is on the device now (`kptools -u`, same code as *Patch → Unpatch*). Ramdisk / Magisk parts are kept. | Nothing from `/data` — works even when the recovery cannot read `/data` |

Which one first? Try **Restore**; if it says it cannot (no saved image, `/data` unreadable, firmware changed), flash **Unpatch**.
If neither helps, flash your stock `boot.img` from fastboot ([`RECOVERY.md`](./RECOVERY.md)).

## Safety rules of *Restore*

It refuses, and changes nothing, when: the saved image fails its SHA-256 check; it belongs to another A/B slot than the one
the recovery runs on (reboot the recovery into the slot that fails to boot first); the installed firmware is visibly different
from the one the image was saved on (system update → it would downgrade the kernel); or it does not fit the partition.
After flashing it re-reads the partition and verifies the checksum.

Both zips also (when `/data` is readable) reset the failed-boot counter, move saved KPMs and the rehook setting to
quarantine so they cannot repeat the loop, and leave a notice that shows up in the module (`leafer-kp bootloop ack` dismisses it).
Bring them back later with `leafer-kp bootloop unquarantine`.

## Good to know

- Recoveries can usually read `/data/adb` even on encrypted phones (it is not file-encrypted), but not on every device
  (metadata encryption / some FDE setups). That is what the *Unpatch* zip is for.
- If your recovery *is* the boot partition (some A/B devices boot the recovery from `boot`), flashing overwrites that recovery.
- The zips use the recovery's own `unzip` and `sha256sum`; the Unpatch zip carries its own `kptools` and `magiskboot`.
- These zips were exercised with stand-in partitions; try them once on your own device **before** you need them, with a
  stock `boot.img` backup on your PC.
