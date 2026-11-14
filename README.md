# OrangeColor

OrangeColor is a simple palette and gradient maker. Shuffle up a color palette, keep the colors you love, then turn it into a gradient.

Live site: **https://orange-color.vercel.app**

Free, no sign-up, and nothing leaves your device.

---

## Features

- **Palettes:** shuffle up 3, 5 or 8 colors with hex codes. Lock the ones you love and press Space to reshuffle the rest. Undo is one key away.
- **Matches and palette ideas:** color harmonies built from your palette, plus a gallery of ready-made palettes you can search by name, mood or color.
- **Gradient maker:** linear, radial, conic and mesh gradients with sRGB, OKLab or OKLCH blending. Copy the CSS or download a wallpaper.
- **Save, share and export:** save favorites, share a palette as a link, or export it as CSS, SCSS, Tailwind, JSON, PNG or Adobe `.ase` swatches.

## Pages

| Page | File | What it does |
|---|---|---|
| Palettes | [index.html](index.html) | Make, lock, shuffle, match, browse and export palettes |
| Gradient | [gradient.html](gradient.html) | Gradient builder and export |

## How it's built

Plain HTML, CSS and JavaScript: no framework, no build step and no dependencies beyond one Google Font (Inter).

- [assets/tinto.js](assets/tinto.js): shared code for every page. It covers color math (OKLab and OKLCH), color naming, palette state, the header, footer and dialogs, and Apple-style spring animations.
- [assets/tinto.css](assets/tinto.css): shared styles, theme tokens for light and dark mode, and the motion and accessibility rules.
- Each page keeps its own page-specific code inline.

The current palette lives in the URL hash (for example `#FF8A7A-FFC27A-8FE3C0-8CC7FF-B9A4FF`), so any palette can be shared just by copying the link. Saved palettes, the last palette and the theme are kept in the browser's `localStorage`.

```
.
├── index.html            Palettes
├── gradient.html         Gradient maker
├── sitemap.xml
└── assets/
    ├── tinto.js          Shared logic
    ├── tinto.css         Shared styles
    ├── og-image.png      Social share preview (1200×630)
    ├── favicon-*.png     Tab and search-result icons (48, 96, 192 px)
    ├── apple-touch-icon.png
    └── logo/             Logo files (SVG)
```

## Run it locally

Any static file server works. From the project folder:

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Deploying

The site is hosted on Vercel and deploys automatically from the `main` branch. There's no build command: the project folder is published as-is, and `vercel.json` redirects the old page addresses to the home page.

## Credits

Designed and developed by **Lwin Min Paing**.
