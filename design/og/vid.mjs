import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
fs.rmSync('frames',{recursive:true,force:true});fs.mkdirSync('frames');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('file:///tmp/cp/og/og.html?t=home&v'); await p.evaluate(() => window.ready); await p.waitForTimeout(300);
const FPS=30, N=FPS*6;
for (let f=0; f<N; f++) { await p.evaluate((t)=>render(t), f/FPS); await p.screenshot({ path: `frames/f${String(f).padStart(3,'0')}.png` }); }
console.log(await p.evaluate(()=>COL));
await b.close();
