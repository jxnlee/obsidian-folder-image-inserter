# Folder Image Inserter

A small (vibecoded) Obsidian plugin that inserts an `![[...]]` embed for every image in a folder, sorted by filename, at your cursor. Put it together quickly without much thought as it's for my own niche personal use-case.

```
![[photo1.png]]
![[photo2.png]]
![[photo10.png]]
```

## Usage

With a note open in editing mode, either:

- **Command palette** → *Folder Image Inserter: Insert all images from a folder* → pick the folder, or
- **File explorer** → right-click a folder → *Insert images into current note*.

Details:

- Natural sort order (`img2` before `img10`), case-insensitive.
- Supported: png, jpg, jpeg, gif, bmp, svg, webp, avif, tif, tiff.
- Only the chosen folder, not its subfolders.
- Links use the full vault path (e.g. `![[Attachments/trip/photo1.png]]`), so images with the same name in different folders never conflict.

## Settings

- **Default folder**: limits the command palette's folder picker to this folder and its subfolders (e.g. `Attachments`). Leave it empty to pick from every folder in the vault. If the folder doesn't exist, the picker falls back to the whole vault. The right-click menu works on any folder regardless.

## Installation

### With BRAT (easiest for a GitHub-hosted plugin)

1. Install **BRAT** from Community plugins.
2. BRAT → *Add Beta plugin* → paste this repo's URL.
3. Enable **Folder Image Inserter** in Settings → Community plugins.

### Manually

1. Download `main.js` and `manifest.json` from the **Assets** of the latest [release](../../releases) (not the "Source code" zip, which only has the TypeScript source).
2. Put them in `<your vault>/.obsidian/plugins/folder-image-inserter/`.
3. Reload Obsidian and enable the plugin.

## Development

```bash
npm install
npm run dev     # rebuilds main.js on every save
npm run build   # type-check + production build
```

For live testing, clone the repo into `<test vault>/.obsidian/plugins/folder-image-inserter/`.

## Releasing

```bash
npm version patch   # or minor / major — updates manifest.json and versions.json, commits and tags
git push --follow-tags
```

The GitHub Action builds the plugin and publishes a release with `main.js` and `manifest.json` attached.

## License

MIT
