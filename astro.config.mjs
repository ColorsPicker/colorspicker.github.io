// @ts-check
import { defineConfig } from 'astro/config';

// SITE and BASE come from the GitHub Pages workflow (actions/configure-pages).
// Production: https://colorspicker.github.io (org site, served at the root). Locally: http://localhost:4321/.
const site = process.env.SITE || 'https://colorspicker.github.io';
const base = process.env.BASE || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
