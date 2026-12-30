# Leafer branding

| Name | Short | Description |
| --- | --- | --- |
| **Leafer KernelPatch** | LeaferKP, `KP` | Other KernelPatch as usual. |
| **Leafer KP Standalone** | Leafer SA, `SA` | A standalone implementation of Leafer KernelPatch for outside APatch environment. |

Logo files live in [`assets/brand/`](./assets/brand/) (`svg/` uses `currentColor`, `png/` are transparent white/black exports):

| File | Use |
| --- | --- |
| `leafer-kernelpatch-{white,black}.png` / `.svg` | Full logo + "KernelPatch" |
| `leafer-kp-standalone-{white,black}.png` / `.svg` | Full logo + "KP Standalone" |
| `leafer-mark-*`, `leafer-wordmark-*` | Symbol only / "Leafer" with the symbol |
| `leafer-kp-*`, `leafer-sa-*` | Same as the symbol (kept so older links keep working) |

## Terms

- The **source code** is licensed under the GPL (see `LICENSE`). The GPL does **not** grant any right to the Leafer
  name or logos.
- The Leafer name and logos are © Leafer contributors, all rights reserved. You may use them to refer to this project
  (links, articles, screenshots).
- If you fork and distribute a modified build, please rename it and replace the logos, so users cannot confuse your
  build with the official one.

## Module banner

`module/banner.png` is cropped and resized from story artwork of the game *Stella Sora* (`Story main 10001 009 03`),
© Yostar and the respective rights holders, via the
[Stella Sora Wiki](https://stellasora.miraheze.org/wiki/Special:Redirect/page/24341) (CC BY-SA 4.0 unless otherwise noted).
**This project does not own or license it.** Remove it (and the `banner=` line in `module/module.prop`) if a rights holder
asks, or if you are not sure you may redistribute it.

## Gallery artwork

The pictures in `webui/public/gallery/` have their own terms, separate from the code (GPL-3.0 / MIT). The full notes are
in [`webui/public/gallery/LICENSE.md`](./webui/public/gallery/LICENSE.md).

- **`stella-sora-*.webp`** (shown on the About page): artwork from the game *Stella Sora*, © Yostar and the respective
  rights holders, via the Stella Sora Wiki. **This project does not own or license them**, and neither does "Leafer"
  branding apply to them. Remove them if a rights holder asks, or if you are not sure you may redistribute them.
- **`night-aurora.webp`, `night-lake.webp`** (bundled, not shown):
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), © 2026 Leafer contributors. You may share and
  adapt them with attribution, for non-commercial use, under the same licence. The licence only covers what the licensor
  owns.

To change which pictures are used, edit `webui/public/gallery/manifest.json`.

> Maintainers: edit this file if you want different terms.
