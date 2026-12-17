# Colorpicker

Free color tools that run in the browser, in English and Russian. A static Astro site for GitHub Pages.

| Tool | English | Russian |
| --- | --- | --- |
| Image color picker + palette from image | `/` | `/ru/` |
| Color pages (5,087 named colors, any HEX via `color/#rrggbb`) | `/color/{hex}/` | `/ru/color/{hex}/` |
| Converter + 12 pair pages | `/convert/`, `/convert/hex-to-rgb/` | `/ru/convert/…` |
| Palette generator (Space, locks, harmonies, undo, export) | `/palette-generator/` | `/ru/palette-generator/` |
| Contrast checker (WCAG 2.2 + APCA, auto fix) | `/contrast-checker/` | `/ru/contrast-checker/` |
| Color blindness simulator (whole image and single color) | `/color-blindness-simulator/` | `/ru/color-blindness-simulator/` |

## Commands

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
```

## Deploy

`.github/workflows/deploy.yml` builds and publishes on every push to `main`.
In the repository settings, open **Pages** and set **Source** to **GitHub Actions**.
The workflow passes the Pages address and base path to Astro (`SITE`, `BASE`), so the same code works
on `user.github.io`, on `user.github.io/repo/` and on a custom domain.

## Where things are

- `src/lib/color.ts` — all color math (formats, WCAG, APCA, harmonies, k-means palette, color blindness).
- `src/lib/i18n.ts` — all interface text in English and Russian.
- `src/lib/colorpage.ts` — color page markup, shared by prebuilt pages and the in-browser page.
- `src/views/` — one component per tool; `src/pages/` and `src/pages/ru/` are thin wrappers.
- `src/scripts/` — browser code for each tool.
- `src/data/colors.json`, `public/colors.json` — color names. Regenerate with `scripts/build-colors.mjs`.

Color names come from [color-name-list](https://github.com/meodai/color-names) by meodai (MIT).
