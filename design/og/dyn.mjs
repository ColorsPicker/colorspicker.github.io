import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const D = JSON.parse(fs.readFileSync('/tmp/cp/og/data.json'));
const OUT = process.argv[2] || '/tmp/cp/og/dyn';
const only = process.argv[3]; // 'sample' to render a few
fs.mkdirSync(OUT + '/c', { recursive: true }); fs.mkdirSync(OUT + '/f', { recursive: true }); fs.mkdirSync(OUT + '/p', { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
const page = async () => { const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 0.75 }); await p.goto('file:///tmp/cp/og/dyn.html'); await p.evaluate(() => document.fonts.load('600 40px UB').then(() => document.fonts.load('600 20px ON'))); await p.evaluate(() => { color('2596be', 'x'); }); await p.waitForTimeout(300); return p; };
const shot = (p, path) => p.screenshot({ path, type: 'jpeg', quality: 72 });
const FN = { red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', cyan: 'Cyan', blue: 'Blue', purple: 'Purple', pink: 'Pink', brown: 'Brown', white: 'White', gray: 'Gray', black: 'Black' };
const p0 = await page();
const uniq = (l) => [...new Set(l)];
for (const [f, l] of Object.entries(D.fam)) {
  const list = uniq(l).filter((h, i, a) => true);
  const step = Math.max(1, list.length / 96); const pick = Array.from({ length: Math.min(96, list.length) }, (_, i) => list[Math.floor(i * step)]);
  await p0.evaluate(([t, s, pk]) => fam(t, s, pk), [`${FN[f]} colors`, 'Every named shade, from light to dark, with HEX codes.', pick]);
  await shot(p0, `${OUT}/f/${f}.jpg`);
}
const famCols = Object.values(D.fam).map((l) => { const u = uniq(l); const st = u.length / 14; return Array.from({ length: 14 }, (_, i) => u[Math.floor(i * st)]); });
await p0.evaluate(([t, s, fc]) => all(t, s, fc), ['All named colors', 'Thousands of named shades in 12 color families.', famCols]);
await shot(p0, `${OUT}/og-colors.jpg`);
const V = { hex: '#2596BE', rgb: 'rgb(37, 150, 190)', hsl: 'hsl(196, 67%, 45%)', cmyk: 'cmyk(81%, 21%, 0%, 25%)' };
for (const a of Object.keys(V)) for (const c of Object.keys(V)) if (a !== c) {
  await p0.evaluate(([a, c, va, vc]) => pair(a, c, va, vc), [a, c, V[a], V[c]]);
  await shot(p0, `${OUT}/p/${a}-to-${c}.jpg`);
}
let todo = D.colors; if (only === 'sample') todo = todo.filter((_, i) => i % 1000 === 0);
const N = 6; const pages = [p0, ...(await Promise.all(Array.from({ length: N - 1 }, page)))];
let k = 0; const t0 = Date.now();
await Promise.all(pages.map(async (p) => { while (k < todo.length) { const [h, n] = todo[k++]; await p.evaluate(([h, n]) => color(h, n), [h, n]); await shot(p, `${OUT}/c/${h}.jpg`); } }));
console.log('done', todo.length, (Date.now() - t0) / 1000 + 's');
await b.close();
