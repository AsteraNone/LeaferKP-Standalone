# Working with upstream

```
KernelSU-Next/KPatch-Next-Module (KOWX712)  ──►  Leafer KP Standalone   (module scripts, patch/, webui/)
bmax121/APatch (boot_*.sh)                  ──►  module/patch/*.sh
KernelSU-Next/KPatch-Next + bmax121/KernelPatch ──► Leafer KernelPatch  ──► binaries bundled by build.sh
```

## What is Leafer-specific

| Area | Files |
| --- | --- |
| Identity | `module/module.prop`, `version.properties`, `build.sh` (generates `update.json`) |
| Paths / ids | `module/{customize,action,service,status,post-fs-data,uninstall}.sh`, `webui/index.js` (`modDir`, `persistDir`), `localStorage` keys `leafer-kp_*` |
| UI | `webui/{index.html,styles.css,theme.css,route.js,about.js,brand.js}`, `webui/brand/`, `webui/public/gallery/`, new strings in `webui/public/locales/strings/{en,id}.xml` |
| Docs / CI | `README.md`, `NOTICE`, `BRANDING.md`, `CHANGELOG.md`, `docs/`, `.github/` |
| Untouched logic | `webui/page/*.js` (only storage keys renamed), `webui/language.js`, `webui/pull-to-refresh.js`, `module/patch/*.sh` (only comments / messages) |

## Merging upstream changes

```bash
git remote add upstream-module https://github.com/KernelSU-Next/KPatch-Next-Module.git
git fetch upstream-module
git checkout -b sync/module-$(date +%F)
git merge upstream-module/main
```

Expect conflicts in `module/*.sh`, `webui/index.html`, `webui/styles.css`, `webui/route.js`, `webui/index.js`. Rules of thumb:

1. **Logic** (shell scripts, `webui/page/*.js`): take upstream, then re-apply the identifiers (`leafer-kp-standalone`,
   `/data/adb/leafer-kp`, `leafer-kp_` storage keys).
2. **Markup / CSS**: keep Leafer's files, and port upstream's new elements/ids by hand — the JS finds elements by id, so
   a new upstream id must exist in `index.html`.
3. New strings: add the key to `en.xml` (and `id.xml`); other languages fall back to English.
4. Version bump of KernelPatch: publish the matching Leafer KernelPatch release, then re-run the module build. With
   `leafer-kp="latest"` the version is picked up automatically (pin a tag in `version.properties` to freeze it).

Quick leftovers check:

```bash
grep -rIn "KPatch-Next-014\|kp-next-014" --exclude-dir=node_modules --exclude-dir=.git . | grep -v "customize.sh\|docs/\|CHANGELOG\|README"
```
