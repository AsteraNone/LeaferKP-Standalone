<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/png/leafer-kp-standalone-white.png">
  <img alt="Leafer KP Standalone" src="assets/brand/png/leafer-kp-standalone-black.png" height="120">
</picture>

**A standalone implementation of Leafer KernelPatch for outside APatch environment.**

</div>

---

**Leafer KP Standalone** (short name: **Leafer SA**) is a root module that brings **KPM (KernelPatch Module)** support to
**Magisk, KernelSU and KernelSU-Next** — without forcing you to switch to APatch. It bundles the
[Leafer KernelPatch](https://github.com/AsteraNone/LeaferKernelPatch) binaries (`kpimg`, `kptools`, `kpatch`),
a boot image patcher and a WebUI.

It is a rebranded and redesigned fork of [KPatch-Next-Module](https://github.com/KernelSU-Next/KPatch-Next-Module)
(KOWX712, based on the KPatch-Next port by rifsxd).

## Features

- Patch / unpatch the boot image (extract → patch with `kptools` → repack → optionally flash).
- Load, control, unload and embed KPMs; KPMs are re-loaded at every boot.
- Per-app **Exclude** list, **Rehook syscall** switch.
- New WebUI built on **Material Design 3**: tonal Leafer-green palette (light/dark), top app bar, navigation bar, About page, optional Material You colors, 15 languages.
- Two interface styles, switchable in *Settings > Appearance > Interface style*: **Material Design 3** (default) and **Leafer Fluent** (the previous look: mica glow, hairline cards, floating dock).

## Requirements

- arm64 device, Magisk / KernelSU / KernelSU-Next (not APatch — it already includes KernelPatch).
- A WebUI host: KernelSU(-Next) manager, or [KsuWebUIStandalone](https://github.com/KOWX712/KsuWebUIStandalone).
- Kernel with `CONFIG_KALLSYMS_ALL=y`, and **without** built-in KPM (`CONFIG_KPM=y`); the patcher checks both.

## Install

1. Download `LeaferKP-Standalone.zip` from [Releases](https://github.com/AsteraNone/LeaferKP-Standalone/releases).
2. Flash it in your root manager and reboot.
3. Open the module's WebUI → **Patch** → follow the steps (pick *Flash to device* for a direct install), then reboot.

> Back up your original `boot.img` first. Patching a boot image always carries a risk of a boot loop.

If you used **KPatch-Next** before: disable/remove it first (both would load the same KPMs). Your exclude list is imported
automatically on first install.

## Build

```bash
# needs: node 22 + pnpm, curl, jq, zip, unzip
./build.sh          # -> out/LeaferKP-Standalone-v<module>-kp<kernelpatch>-<hash>.zip
./build.sh clean
```

`build.sh` builds the WebUI, downloads the Leafer KernelPatch binaries from the release named in
[`version.properties`](./version.properties) (`kpatch-android`, `kptools-android`, `kpimg-linux`) and `magiskboot` from Magisk,
stamps the version into `module.prop`, and zips everything. GitHub Actions does the same on every push; a `v*` tag publishes a release.

`version.properties` is the single source of truth for versions and the repo name; the WebUI About page reads it at build time.

## Repository layout

| Path | Content |
| --- | --- |
| `module/` | Magisk/KSU module files (scripts, `patch/`, banner, icon). `bin/` and `webroot/` are build outputs. |
| `webui/` | Vite + Material Web WebUI source (`index.html`, `styles-m3.css` / `styles-fluent.css`, `theme-*.css`, `design.js`, `page/`, `public/gallery/`). |
| `assets/brand/` | Logos (SVG + PNG). |
| `docs/UPSTREAM.md` | How to sync from the upstream projects. |

### Customising the About gallery

Put your own pictures in `webui/public/gallery/` and list them in `webui/public/gallery/manifest.json`.
Two random pictures are used each time the About page opens.

## Credits

- [bmax121/KernelPatch](https://github.com/bmax121/KernelPatch) and [APatch](https://github.com/bmax121/APatch) — original KernelPatch and boot patch scripts.
- [KernelSU-Next/KPatch-Next](https://github.com/KernelSU-Next/KPatch-Next) — KernelPatch 0.14 port (rifsxd and contributors).
- [KOWX712](https://github.com/KOWX712) — KPatch-Next-Module and its WebUI.
- [topjohnwu/Magisk](https://github.com/topjohnwu/Magisk) — `magiskboot`.
- [Material Web](https://github.com/material-components/material-web) and [kernelsu-alt](https://www.npmjs.com/package/kernelsu-alt).
- The WebUI follows the [Material Design 3](https://m3.material.io/) guidelines; the layout concept is adapted from the ASTERA redesign mock-up.
- About-page pictures (`webui/public/gallery/`) are licensed under CC BY-NC-SA 4.0, not under the code licences; see [`BRANDING.md`](./BRANDING.md).

See [`NOTICE`](./NOTICE).

## License

| Part | License |
| --- | --- |
| Module (scripts, build, docs) | [GPL-3.0](./LICENSE) |
| WebUI (`webui/`) | [MIT](./webui/LICENSE) |
| Gallery pictures (`webui/public/gallery/*.webp`) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| Leafer KernelPatch binaries (`kpimg`, `kptools`, `kpatch`) | GPL-2.0 — source in [LeaferKernelPatch](https://github.com/AsteraNone/LeaferKernelPatch) |
| `magiskboot` | GPL-3.0 — [Magisk](https://github.com/topjohnwu/Magisk/blob/master/LICENSE) |
| APatch boot scripts (`module/patch/`) | GPL-3.0 — [APatch](https://github.com/bmax121/APatch) |
| Leafer name & logos | not GPL/MIT — see [`BRANDING.md`](./BRANDING.md) |
