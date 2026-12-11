# Leafer KP Standalone — Changelog

## v0.0.1-kp0.14.0

First Leafer release, forked from KPatch-Next-Module (KernelPatch 0.14.0).

- Rebranded: **Leafer KP Standalone** / **Leafer SA**; module id `leafer-kp-standalone`, data dir `/data/adb/leafer-kp`.
- New WebUI: Leafer palette (light/dark), hero status card, segmented info rows (tap to copy), floating dock with
  gliding capsule, new settings page, optional Material You colors.
- New **About** page (hero, source links, description, random gallery, credits).
- Imports the exclude list from KPatch-Next or APatch on first install; warns if the KPatch-Next module is still enabled.
- Fix: uninstall now removes the `service.d` status script (the old module used mismatching file names).
- `build.sh`: versions come from `version.properties`, binaries from the Leafer KernelPatch release, no more
  `pnpm build || pnpm install && pnpm build` precedence bug, works outside a git checkout.
- Fix: added the standard `META-INF/com/google/android/{update-binary,updater-script}` stub. Some KernelSU forks (e.g. BakaSU)
  refuse to flash a zip without it (`specified file not found in archive`). `build.sh` now verifies the zip layout.
- GitHub Actions workflow builds the zip and publishes releases for `v*` tags.
