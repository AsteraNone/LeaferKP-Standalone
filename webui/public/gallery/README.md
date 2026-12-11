# Gallery

The About page shows two random pictures from this folder (hero card + gallery card).

To use your own artwork: drop `.png` / `.jpg` / `.webp` / `.svg` files here and list them in `manifest.json`:

```json
{ "images": ["my-picture.webp", "another.jpg"] }
```

Wide pictures (about 2:1) work best. The foreground text is always white, so the pictures are darkened automatically.
The bundled `*.svg` files are generated placeholders (original artwork, same license as the WebUI).
