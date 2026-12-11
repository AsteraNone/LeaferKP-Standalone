# Gallery

The About page shows two different random pictures from this folder (hero card + gallery card).

To change the artwork: drop `.webp` / `.jpg` / `.png` / `.svg` files here and list them in `manifest.json`:

```json
{ "images": ["my-picture.webp", "another.jpg"] }
```

Tips
- Landscape pictures (about 3:2 or wider) work best. The hero card shows the whole picture, the gallery card shows a wide crop anchored to the bottom (see `.about-gallery .about-bg` in `styles.css`).
- The foreground text is always white, so dark / night scenes read best. A light scrim is applied automatically.
- Keep each file small (WebP, ~150 KB) - they are bundled inside the module zip.

Licensing
- `night-aurora.webp` and `night-lake.webp` are licensed under **CC BY-NC-SA 4.0** (see `LICENSE.md` here), not under the GPL / MIT licences of the code.
- If you add or replace pictures, make sure you have the right to redistribute them and update `LICENSE.md` accordingly.
