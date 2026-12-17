// Builds the tools (all 14 languages) into app/www for the Android app.
// Color and catalog pages are not bundled: links to them open the live site.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ONLINE = process.env.ONLINE || 'https://colorspicker.github.io';
const app = path.resolve(import.meta.dirname, '..');
const root = path.resolve(app, '..');
const www = path.join(app, 'www');

fs.rmSync(www, { recursive: true, force: true });
execSync(`npx astro build --outDir "${www}"`, { cwd: root, stdio: 'inherit', env: { ...process.env, APP: '1', BASE: '/', SITE: ONLINE } });

// Drop what the app doesn't need.
for (const p of ['og', 'colors', 'robots.txt']) fs.rmSync(path.join(www, p), { recursive: true, force: true });
for (const f of fs.readdirSync(www)) if (/^sitemap.*\.xml$/.test(f)) fs.rmSync(path.join(www, f));
for (const d of fs.readdirSync(www)) {
  const c = path.join(www, d, 'colors');
  if (fs.existsSync(c)) fs.rmSync(c, { recursive: true, force: true });
}

// Every bundled page path, so the app script knows which links stay local.
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') pages.push('/' + path.relative(www, dir).split(path.sep).join('/') + (dir === www ? '' : '/'));
  }
})(www);
const local = pages.map((p) => p.replace('//', '/'));

const LANGS = ['en', 'ru', 'es', 'de', 'fr', 'pt', 'it', 'pl', 'uk', 'tr', 'id', 'ja', 'zh', 'ko'];
const js = `(function(){
var ONLINE=${JSON.stringify(ONLINE)},LOCAL=new Set(${JSON.stringify(local)}),L=${JSON.stringify(LANGS)};
document.documentElement.classList.add('is-app');
// First launch: open the tools in the phone's language.
try{if(location.pathname==='/'&&!localStorage.getItem('cp.app.lang')){localStorage.setItem('cp.app.lang','1');var l=(navigator.language||'en').toLowerCase().slice(0,2);if(l!=='en'&&L.indexOf(l)>=0){location.replace('/'+l+'/');}}}catch(e){}
// Links to pages that are not inside the app open on the live site.
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var u=new URL(a.getAttribute('href'),location.href);if(u.origin!==location.origin)return;var p=u.pathname;if(!/\\/$/.test(p)&&p.indexOf('.')<0)p+='/';if(LOCAL.has(p)||/\\.[a-z0-9]+$/i.test(p))return;e.preventDefault();location.href=ONLINE+p+u.search+u.hash;},true);
// Photos shared to the app from other apps (called by MainActivity).
window.cpShared=function(d){if(window.cpOpenImage){window.cpOpenImage(d);return true;}try{sessionStorage.setItem('cp.shared',d);}catch(e){}var s=location.pathname.split('/')[1];location.href=(L.indexOf(s)>0?'/'+s+'/':'/');return true;};
})();`;
fs.writeFileSync(path.join(www, 'app.js'), js);
let n = 0;
for (const p of local) {
  const f = path.join(www, p, 'index.html');
  const h = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, h.replace('<head>', '<head><script src="/app.js"></script>'));
  n++;
}
console.log(`www: ${n} pages`);
