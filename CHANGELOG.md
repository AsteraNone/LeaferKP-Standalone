# Leafer KP Standalone — Changelog

## v0.0.7

New interface, new logo and a new module banner.

- **Header and Home:** the new Leafer logo with the page name under it, status cards with hexagon badges, grouped rows,
  a floating capsule navigation bar, and the Android version with its SDK level.
- **Power menu:** "Reboot to…" System, Recovery, Bootloader, EDL, Download.
- **KPM page:** the three buttons are now behind a floating **+** button (Embed, Install, Load).
- **Settings:** *Anti Bootloop* and the two boot image rows each have a **?** that explains what they do.
- **Settings > Interface style** is now its own page: Material Design 3 or **Fluent 2** (spring animations); dark, light
  or system theme; accent colour (system/Monet, Jade, Royal Blue, Crimson, Carrot, Grape); reduce blur; floating or docked
  navigation; reduce animation; your own picture as the About page background.
- "Use system colors" is now the *System / Monet* accent; a saved setting is carried over.
- No more exit arrow next to the logo on the main pages: use the Back gesture.
- German, Japanese and Italian are now complete, including the new labels.
- Ready for Crowdin (`crowdin.yml` included) or Weblate, see `docs/TRANSLATING.md`: the string files are read as
  Android resources and a new language file shows up in the menu by itself.
- Fixed: the upload progress and the reason an app list failed to load were never shown.

## v0.0.5-kp0.14.2

APatch-style KPM handling, and bug fixes. **If the module's description ever went blank after a "bootloop suspected"
notice, update to this version.**

**About page**

- The gallery now shows two story pictures from *Stella Sora* (© Yostar, via the Stella Sora Wiki), with the source and
  two wiki links under the card. The card takes the shape of the pictures, so they are not cropped to a strip. The earlier
  pictures are still bundled but not shown.
- The two bundled pictures were damaged in the repository (a line-ending rule had rewritten bytes inside them), so they
  never appeared. The files are restored, and `.gitattributes` now lets git detect binary files.

**New: Embed / Install / Load, as in APatch** (buttons on the KPM page, and `leafer-kp kpm embed|install|load`):

- **Embed** writes the KPM into the boot image. KPMs already inside are kept; one with the same name is replaced.
- **Install** saves the KPM; it is loaded at every boot, starting with the next one.
- **Load** runs it now only. **This changes behaviour:** `leafer-kp kpm load` used to save the KPM for boot as well; use
  `kpm install` for that. KPMs you already saved keep loading at boot.
- The list shows loaded and installed KPMs with *Embedded / Installed / Disabled* badges, and installed ones can be
  switched off and on (`kpm disable|enable`, from the next boot). *Control*, *Unload* and *Remove* are labelled buttons.

Bootloop protection and boot image handling:

- A status message containing `/` could empty `module.prop`, which breaks the module in the root manager.
- The reboot after an automatic restore used `setprop` inside `post-fs-data`, which can deadlock Magisk; it now reboots directly.
- A threshold of `1` treated every normal boot as a bootloop. The range is now 2-9.
- A failed write to the boot partition was reported as success. It is now an error, with a warning not to reboot.
- Saving an image to `Download` could fail and still report success.
- `unpatch` on an image **file** overwrote that file. The file is now left unchanged and the result is saved in `Download`.

KPMs:

- The terminal command and the WebUI saved the same KPM under different file names, so unloading in one did not stop the other
  from loading it at boot.
- Arguments given with `--args` are now saved with the installed KPM and used again at boot.
- A saved KPM that is also embedded in the boot image is skipped at boot instead of being logged as failed.
- Embedding a KPM whose name is longer than 31 bytes now passes a shorter name (`-N`). This needs Leafer KernelPatch 0.14.2:
  `-N` did not work in earlier releases. 0.14.2 also fixes embedded KPM arguments whose length is a multiple of 16.

WebUI:

- KPM arguments containing quotes or brackets were changed before they reached `kptools`.
- Clearing the parameters of an embedded KPM had no effect.
- Embedded KPMs with unusual names were silently dropped when patching again.
- A failed patch deleted the uploaded KPMs, and opening the KPM page deleted the patch page's working files.
- Pressing *Start* before the boot image had been read dropped the KPMs embedded in it; the button now waits.
- `patch --keep` with a name that is not in the image crashed `kptools`; it is now refused with a message.
- The list of embedded KPMs from a previously read image was kept after unpatching.

Exclude list:

- A config imported from APatch showed root-allowed apps as excluded.
- Removing one app no longer un-excludes another app that shares its user id.
- `exclude add` no longer joins the new entry to the last line when the file has no final newline.

Build and scripts:

- `scripts/set-owner.sh` had lost its placeholder and rewrote itself; it now reads the current owner from `version.properties`.
- A local build no longer reuses binaries downloaded for an older core release.

## v0.0.4-kp0.14.1

- **Rescue zips for custom recovery**: `LeaferKP-Rescue-Restore.zip` (flash back the known-good boot image, with checksum / slot / firmware checks) and
  `LeaferKP-Rescue-Unpatch.zip` (remove KernelPatch from the current boot image; needs nothing from `/data`). Built by `build.sh`, attached to
  every release. They also reset the boot counter and quarantine saved KPMs. See `docs/RESCUE-RECOVERY.md`.
- **Bootloop protection** (on by default): saves the boot image that booted fine (`/data/adb/leafer-kp/bootloop/good.img`, SHA-256 +
  firmware fingerprint), counts boot attempts that never reach a confirmed boot, quarantines KPMs / rehook setting after the 2nd
  and restores the known-good boot image after the 3rd (once per loop; refused on checksum / slot / firmware mismatch). The running
  image is also backed up right before the module flashes a new one. Controls: Settings row in the WebUI and
  `leafer-kp bootloop …`. It cannot help when the kernel dies before userspace — see `docs/BOOTLOOP-PROTECTION.md`.
Hardening (from an external code review; each point was checked against the code first):

- **WebUI XSS fixed**: KPM metadata, app labels, uploaded file names and process output were put into `innerHTML` unescaped. They are
  now escaped (`escapeHtml`), and names used in shell commands go through POSIX single-quote escaping (`shq`) or a safe file-name
  key (`fileKey`); embedded KPM names that are not plain identifiers are never passed to `kptools`.
- **KPMs are no longer deleted when loading fails** at boot: `service.sh` keeps the file and writes `/data/adb/leafer-kp/boot.log`
  (`leafer-kp log`, and a warning in `leafer-kp status`).
- **Boot patcher**: the real exit code is now printed on unpack/repack/flash errors (it printed the status of the `[ ]` test, i.e. 0);
  the flash condition is explicit and no longer reports "Flashed" when nothing was flashed (e.g. `--image file --flash`).
- **Binaries verified**: `build.sh` checks `kpatch`/`kpimg`/`kptools` against the core release's `SHA256SUMS` (fails on mismatch or when
  missing; `LEAFER_ALLOW_UNVERIFIED=1` overrides for old releases).
- Automatic releases can be paused with the repository variable `LEAFER_AUTO_RELEASE=off`.
- `leafer-kp exclude`: removed the `--user` option. Exclusion is by app id (like the WebUI and the boot script), so a per-user flag could
  not be honoured after reboot.
- Boot patcher: the "already patched?" test uses `grep -q` instead of `[ $(…) ]` (fragile with empty/multi-line output).
- `leafer-kp exclude add|remove` validate the package name (CSV-safe) before touching the config.
- New docs: `docs/RECOVERY.md`, `SECURITY.md`.

- **Support: with No WebUI**: new `leafer-kp` terminal command (`module/cli/leafer-kp`, also reachable as `su -c leafer-kp`)
  that does everything the WebUI does — status, KPM list/load/unload/info/ctl, exclude list, rehook, boot image
  info/patch/unpatch (with embedded KPMs), reboot — plus an interactive menu. The module's **Action** button now prints
  the status summary (and still opens KsuWebUIStandalone when installed). The installer prints how to manage the module
  depending on the root manager. See `docs/NO-WEBUI.md`.
- **Automatic versions**: the module version now comes from the Git tag (`v0.0.2` -> `0.0.2`, untagged commits become
  `<tag>-dev.<n>`), `versionCode` is derived from it, and the KernelPatch version is read from the bundled Leafer
  KernelPatch release. Both appear in `module.prop`, the zip name and the About page. `update.json` is generated by the
  build and published as a release asset (`module.prop` `updateJson` points to it).
- **Automatic releases**: when Leafer KernelPatch publishes a newer release, the workflow (every 6 hours, or instantly
  through `repository_dispatch`) publishes a new module release by itself, bumping the patch number. See `docs/AUTO-RELEASE.md`.
- Fixed: About gallery pictures were corrupted by line-ending conversion (the repository had `** text eol=lf` without a
  binary exception for `.webp`); `.gitattributes` now marks images as binary.

## v0.0.1-kp0.14.0

First Leafer release, forked from KPatch-Next-Module (KernelPatch 0.14.0).

- Rebranded: **Leafer KP Standalone** / **Leafer SA**; module id `leafer-kp-standalone`, data dir `/data/adb/leafer-kp`.
- New WebUI built on Material Design 3: tonal Leafer-green palette (light/dark), small top app bar, filled cards and
  list groups (tap a row to copy), navigation bar with pill indicator, new settings page, optional Material You colors.
- Interface style switch (Settings > Appearance): Material Design 3 (default) or Leafer Fluent (previous design). Each style is a separate stylesheet (`webui/styles-m3.css`, `webui/styles-fluent.css`) injected by `webui/design.js`; the choice is stored in `localStorage` (`leafer-kp_design`).
- About gallery pictures are licensed CC BY-NC-SA 4.0 (documented in `BRANDING.md`, `NOTICE`, `webui/public/gallery/LICENSE.md`; credited on the About page).
- New **About** page (hero, source links, description, random gallery of two pictures, credits).
- Imports the exclude list from KPatch-Next or APatch on first install; warns if the KPatch-Next module is still enabled.
- Fix: uninstall now removes the `service.d` status script (the old module used mismatching file names).
- `build.sh`: versions come from `version.properties`, binaries from the Leafer KernelPatch release, no more
  `pnpm build || pnpm install && pnpm build` precedence bug, works outside a git checkout.
- Fix: added the standard `META-INF/com/google/android/{update-binary,updater-script}` stub. Some KernelSU forks (e.g. BakaSU)
  refuse to flash a zip without it (`specified file not found in archive`). `build.sh` now verifies the zip layout.
- GitHub Actions workflow builds the zip and publishes releases for `v*` tags.
