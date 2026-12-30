# Using Leafer KP Standalone without a WebUI

The WebUI is a convenience, not a requirement. On root managers that have no WebUI (for example stock **Magisk**) the
module is managed from the command line with `leafer-kp`, and from the manager's **Action** button.

| Manager | WebUI | Command line | Action button |
| --- | --- | --- | --- |
| KernelSU / KernelSU-Next / forks | built in | yes | yes (status) |
| Magisk | only through KsuWebUIStandalone or MMRL | **yes** | **yes** (status) |

## Running it

Open any terminal app (Termux, an on-device terminal, `adb shell`) and run it as root:

```sh
su -c leafer-kp                 # interactive menu
su -c "leafer-kp status"        # one-shot commands
```

`leafer-kp` is mounted into `/system/bin` by the root manager once the module is enabled and the device has rebooted. If
the command is not found (for instance on a KernelSU setup without a mount module), call it by its full path:

```sh
su -c "sh /data/adb/modules/leafer-kp-standalone/cli/leafer-kp status"
```

## First install (patching the boot image)

Flashing the module only installs the tools; the kernel still has to be patched once, exactly like in the WebUI's *Patch* page.

```sh
su -c "leafer-kp bootinfo"            # shows the kernel and the boot image found (read-only)
su -c "leafer-kp patch --flash"       # patch and flash the current slot (asks for confirmation; add -y to skip)
su -c "leafer-kp reboot"
su -c "leafer-kp status"              # should say: Status active
```

Useful variants:

| Command | What it does |
| --- | --- |
| `patch --save` | Do not flash; store the patched image in `/sdcard/Download` (flash it with fastboot / recovery yourself). This is the default without `--flash`. |
| `patch --image /sdcard/boot.img` | Patch a boot image file instead of the live partition. |
| `patch --next-slot` | Target the other A/B slot (e.g. after an OTA). |
| `patch --kpm demo.kpm --kpm-args "x" --kpm-event pre-kernel-init` | Embed a KPM into the kernel image (several `--kpm` allowed; `--kpm-args` / `--kpm-event` apply to the `--kpm` before them). |
| `patch --keep hello` | Keep a KPM that is already embedded in the image (see `bootinfo`); needed when you re-patch an image whose KPMs you want to retain. |
| `patch --keep-all` | Keep every KPM that is already embedded in the image. |
| `unpatch` | Remove KernelPatch from the boot image and flash it. |
| `unpatch --image /sdcard/boot.img` | Remove KernelPatch from an image file. The file is left unchanged; the result is saved in `/sdcard/Download`. |

> Back up your original `boot.img` first. The same compatibility checks as in the WebUI apply
> (`CONFIG_KALLSYMS_ALL=y` required, built-in KPM unsupported).

## KPMs: Embed, Install, Load

The same three choices as behind the + button on the WebUI's KPM page (and as in APatch):

| Choice | Command | Takes effect | After a reboot |
| --- | --- | --- | --- |
| **Embed** | `kpm embed <file.kpm>` | after flashing the patched image and rebooting | stays (part of the boot image) |
| **Install** | `kpm install <file.kpm>` | from the next boot | stays (loaded at every boot) |
| **Load** | `kpm load <file.kpm>` | immediately | gone |

```sh
leafer-kp kpm embed hello.kpm --flash           # keeps the KPMs already in the image; --save (default) only writes a file
leafer-kp kpm embed hello.kpm --args "x" --event pre-kernel-init --flash
leafer-kp kpm install /sdcard/Download/hello.kpm --args "x"     # arguments are saved and used at every boot
leafer-kp kpm load /sdcard/Download/hello.kpm --args "x"

leafer-kp kpm list                      # loaded and installed KPMs, with [embedded] / [loads at boot] / [disabled] / [temporary]
leafer-kp kpm info hello                # a KPM by name, or a .kpm file path
leafer-kp kpm ctl hello "some control args"
leafer-kp kpm disable hello             # keep it installed, but do not load it from the next boot
leafer-kp kpm enable hello
leafer-kp kpm unload hello              # unload now and remove the installed copy
leafer-kp kpm uninstall hello           # only remove the installed copy
```

To remove an **embedded** KPM, patch again and `--keep` only the ones you want.

> Since 0.0.5 `kpm load` is temporary. To have a KPM loaded at every boot use `kpm install`.

## Daily use

```sh
leafer-kp status                         # active/inactive, KernelPatch version, KPM count, rehook, exclude count

leafer-kp exclude list
leafer-kp exclude add com.example.app     # applied immediately and at every boot (by app id, like the WebUI)
leafer-kp exclude remove com.example.app
leafer-kp exclude apply                   # re-apply the whole list now

leafer-kp log                              # KPM load results of the last boot (failed ones are kept)
leafer-kp rehook status | enable | disable
```

The command line and the WebUI share the same data (`/data/adb/leafer-kp`: `kpm/`, `package_config`, `rehook`), so you can
mix both freely.

## The Action button

Tapping *Action* on the module (Magisk 28+, KernelSU) prints the same summary as `leafer-kp status`, plus a reminder of the
terminal commands. If KsuWebUIStandalone is installed it is also opened.

## Notes

- Run it as root (`su`); only `help` and `version` work without.
- `leafer-kp` is a plain shell script (`module/cli/leafer-kp`); it reuses the module's `patch/boot_*.sh` scripts and the
  bundled `kpatch`, `kptools` and `magiskboot`, so behaviour matches the WebUI.
- The command logic was tested against stand-in binaries; on a real device keep a boot image backup at hand before the first patch.
