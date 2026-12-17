import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage();
for (const [src, size, out] of [['icon.svg',32,'favicon-32.png'],['icon.svg',180,'apple-touch-icon.png'],['icon.svg',192,'icon-192.png'],['icon.svg',512,'icon-512.png'],['maskable.svg',512,'icon-maskable-512.png'],['icon.svg',256,'preview.png']]) {
  const svg = fs.readFileSync(src, 'utf8');
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: 'out/' + out, omitBackground: true });
}
await b.close();
