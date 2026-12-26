# Gallery

The About page shows two different random pictures from `manifest.json` (top card + gallery card) every time it opens.
Files that are in this folder but not listed (`night-*.webp`, the `.svg` drawings) are not shown.

To change the artwork, put `.webp` / `.jpg` / `.png` / `.svg` files here and list them:

```json
{ "images": ["my-picture.webp", { "file": "another.jpg", "position": "50% 40%", "bright": true }] }
```

- `position` (optional): where the subject is, as a CSS `background-position`, so that cropping keeps it.
- `bright` (optional): darkens the shade over a light picture so that the white text stays readable.

Tips

- Landscape pictures of about 1.4:1 work best: the gallery card has that shape and shows the whole picture.
- Keep each file small (WebP, under ~150 KB): they are bundled inside the module zip.

Licensing: see [`LICENSE.md`](./LICENSE.md). If you add or replace pictures, make sure you have the right to
redistribute them and update that file.
