import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const k of ['home','color-picker','palette','contrast','convert','blind','names']) {
  await p.goto('file:///tmp/cp/og/og.html?t=' + k); await p.waitForTimeout(400);
  await p.screenshot({ path: `out/og-${k}.png` });
}
await b.close();
