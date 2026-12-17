# Per-page OG images (dyn.html + dyn.mjs)

Renders 900x473 JPEGs into public/og/:
- c/<hex>.jpg for every named color (shared by all languages)
- f/<family>.jpg for the 12 color families, og-colors.jpg for /colors/
- p/<a>-to-<b>.jpg for converter pairs

data.json = colors (from src/data/colors.json) + family lists (taken from a built dist/colors/<family>/ page).
Run from this folder with ub.woff2, on.woff2 and out/icon-192.png next to dyn.html:
  node dyn.mjs ../../public/og
Paths inside dyn.mjs/dyn.html point to /tmp/cp/og (the build container); adjust before running locally.
