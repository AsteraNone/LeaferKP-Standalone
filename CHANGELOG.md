# Leafer KP Standalone — Changelog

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
