import * as C from '../lib/color';
import { renderColorPage, colorPageTitle, tFrom } from '../lib/colorpage';
import { FULL_LANGS } from '../lib/i18n-core';
import { $, LANG, route, loadNames, strings } from './ui';

// Colors with a prebuilt page in the current language.
async function pageSet() {
  const names = await loadNames();
  return new Set(names.filter((n) => FULL_LANGS.includes(LANG) || n[2]).map((n) => n[0]));
}

export function initLookup() {
  const f = $<HTMLFormElement>('[data-lookup]');
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = C.parseAny(f.querySelector('input')!.value);
    if (!c) return;
    const h = C.toHex(c).slice(1);
    location.href = (await pageSet()).has(h) ? route(`color/${h}/`) : route('color/#' + h);
  });
}

export async function initAny() {
  const t = tFrom(strings());
  const names = (await loadNames()).map((n) => [n[0], n[1]] as C.Named);
  const set = await pageSet();
  const map = new Map(names);
  const render = () => {
    const c = C.parseHex(decodeURIComponent(location.hash.slice(1)));
    if (!c) return;
    const hex = C.toHex(c).slice(1);
    $('#cp-body').innerHTML = renderColorPage(t, LANG, hex, names, set, map);
    document.title = colorPageTitle(t, '#' + hex, map.get(hex) ?? C.nearestNames(c, names, 1)[0][1]);
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', render);
  render();
}
