# Tinto

**Every photo has a palette.** Tinto pulls the colors out of any image, helps you shape them into a palette, then tests that palette on real designs: in bright sunlight, on night screens, in print, and for people who see color differently.

Live site: **https://tintocolors.netlify.app**

Free, no sign-up, and nothing leaves your device.

---

## Features

- **Pull a palette from any photo:** drop in an image and get its main colors with hex codes, or click anywhere on the photo to pick a shade yourself. Choose 3, 5 or 8 colors.
- **Lock and shuffle:** keep the colors you love and press Space to reshuffle the rest into new harmonies. Undo is one key away.
- **Matches and palette ideas:** eight color harmonies built from your palette, plus a gallery of ready-made palettes you can search by name, mood or color ("dark green", "warm", `#E8553E`).
- **See it in action:** your palette on a website, phone app, social post and business card, checked under 11 real-world conditions (sunlight, office light, dim screen, night shift, print, projector, e-ink and three kinds of color blindness).
- **Gradient maker:** linear, radial, conic and mesh gradients with sRGB, OKLab or OKLCH blending. Copy the CSS or Tailwind class, or download a wallpaper.
- **Contrast check:** WCAG and APCA scores for every text and background pair, how each pair holds up in real conditions, and one-click fixes.
- **Save, share and export:** save favorites, share a palette as a link, or export it as CSS, SCSS, Tailwind (v3 and v4), JSON, PNG or Adobe `.ase` swatches.
- **Keyboard friendly and accessible:** shortcuts for everything (press `?` to see them), light and dark themes, and full support for reduced motion, reduced transparency and increased contrast.

## Pages

| Page | File | What it does |
|---|---|---|
| Welcome | [welcome.html](welcome.html) | Intro with an interactive palette deck and a tour of the features |
| Palette maker | [index.html](index.html) | Extract, edit, lock, shuffle, match, browse and export palettes |
| See it in action | [preview.html](preview.html) | Mockups and real-world viewing conditions |
| Gradient | [gradient.html](gradient.html) | Gradient builder and export |
| Contrast check | [contrast.html](contrast.html) | Readability checks, fixes and a full pair matrix |

## How it's built

Plain HTML, CSS and JavaScript: no framework, no build step and no dependencies beyond two Google Fonts (Bricolage Grotesque and DM Sans).

- [assets/tinto.js](assets/tinto.js): shared code for every page. It covers color math (OKLab and OKLCH, WCAG contrast, APCA, color-blindness simulation), color naming, viewing-condition simulations, palette state, the header, footer and dialogs, and Apple-style spring animations.
- [assets/tinto.css](assets/tinto.css): shared styles, theme tokens for light and dark mode, and the motion and accessibility rules.
- Each page keeps its own page-specific code inline.

The current palette lives in the URL hash (for example `#FF8A7A-FFC27A-8FE3C0-8CC7FF-B9A4FF`), so any palette can be shared just by copying the link. Saved palettes, the last palette and the theme are kept in the browser's `localStorage`.

```
.
├── welcome.html          Welcome page (first page for new visitors)
├── index.html            Palette maker
├── preview.html          See it in action
├── gradient.html         Gradient maker
├── contrast.html         Contrast check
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

Then open http://localhost:5173/welcome.html.

## Deploying

The site is hosted on Netlify and deploys automatically from the `main` branch. There's no build command: the project folder is published as-is.

## Credits

Designed and developed by **Lwin Min Paing**.
