# Automatic releases when Leafer KernelPatch updates

The module always bundles the newest Leafer KernelPatch release (`leafer-kp="latest"` in `version.properties`).
The workflow `.github/workflows/build.yml` keeps the module release in sync **without any manual step**:

1. **Every 6 hours** (cron) and **instantly when the core repository notifies us** (`repository_dispatch`), it runs
   `scripts/auto-release.sh`.
2. The script compares the newest Leafer KernelPatch release tag with the KernelPatch version bundled in the latest
   module release (read from its `update.json` asset, e.g. `v0.0.3-kp0.14.0` -> `0.14.0`).
3. If the core is newer, the workflow builds the module and publishes a new release. The module tag is the highest
   existing `v*` tag with the **patch number + 1** (`v0.0.3` -> `v0.0.4`), so the result is `v0.0.4-kp0.14.1`.
   `module.prop`, the zip name, `update.json` and the About page all show the new versions, and the manager's
   update check sees the new `versionCode`.
4. If nothing changed, the run stops after the check (nothing is built).

Rules / limits

- A pinned core (`leafer-kp="v0.14.0"`) is never updated automatically.
- The very first release (and any release made before `update.json` was published) is done by hand with
  `git tag vX.Y.Z && git push origin vX.Y.Z`. Automation starts from the first release that has an `update.json` asset.
- Releases created by the workflow use `GITHUB_TOKEN`, so they do not trigger a second run.
- Safety checks: the core binaries are verified against the release's `SHA256SUMS` before they are bundled (a missing or
  mismatching checksum fails the build and nothing is published). Beyond that, releases are not reviewed by a human.
- To pause the automation without editing files, create the repository variable `LEAFER_AUTO_RELEASE` with the value `off`
  (*Settings > Secrets and variables > Actions > Variables*). Delete it (or set anything else) to resume. You can also pin
  `leafer-kp` in `version.properties` to a specific core tag.
- GitHub disables scheduled workflows after 60 days without repository activity. If that happens, re-enable the workflow
  in the *Actions* tab, or use the instant notification below (it does not depend on the schedule).

## Instant notification from the core repository (optional)

Without this the new module release appears within 6 hours. For an immediate release:

1. Create a fine-grained Personal Access Token (GitHub > Settings > Developer settings) limited to the **module
   repository** with *Repository permissions > Contents: Read and write* (needed for the dispatch API).
2. In the **core repository** add it as the secret `MODULE_DISPATCH_TOKEN` (Settings > Secrets and variables > Actions).

The core workflow then calls `repository_dispatch` (`leafer-kp-release`) on `<owner>/LeaferKP-Standalone` right after
publishing a release. If the secret is missing the step is skipped.
