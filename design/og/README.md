# Icon, og:image and og:video sources

Rendered with Playwright + Chrome, video encoded with ffmpeg.

1. Copy fonts and the sample photo next to og.html:
   `node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2` → `ub.woff2`,
   `node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2` → `on.woff2`,
   `public/samples/feathers.webp` → `feathers.webp`.
2. `node icons.mjs` → icons in `out/`; `node og.mjs` → `out/og-*.png`.
3. `node vid.mjs` renders 180 frames, then
   `ffmpeg -framerate 30 -i frames/f%03d.png -c:v libx264 -pix_fmt yuv420p -crf 24 -movflags +faststart out/og-video.mp4`.
4. Convert og PNGs to JPEG (quality 88) into `public/og/`.

Scripts use absolute /tmp paths from the build machine; adjust the paths in the .mjs files before running.
