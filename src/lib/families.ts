// Color catalog: named colors grouped by hue family, for the browsable /colors/<family>/ pages.
import * as C from './color';
import { NAMES, pagesFor } from './names';
import type { Lang } from './i18n-core';

export const FAMILIES = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink', 'brown', 'white', 'gray', 'black'] as const;
export type Fam = (typeof FAMILIES)[number];
// A representative swatch per family for the family links.
export const FAM_SWATCH: Record<Fam, string> = {
  red: '#d7263d', orange: '#f28c28', yellow: '#f5d327', green: '#3aa655', cyan: '#1fb5c9', blue: '#2a6fdb',
  purple: '#7b4bc4', pink: '#ec6fa8', brown: '#8b5a2b', white: '#f6f4ee', gray: '#8a9099', black: '#1c1c1e',
};

const all = new Map<Fam, { h: string; n: string; l: number }[]>(FAMILIES.map((f) => [f, []]));
for (const [h, n] of NAMES) {
  const c = C.parseHex(h)!;
  all.get(C.family(c) as Fam)!.push({ h, n, l: C.rgbToLab(c).l });
}
for (const list of all.values()) list.sort((a, b) => b.l - a.l);

const cache = new Map<Lang, Map<Fam, { h: string; n: string }[]>>();
export function familiesFor(lang: Lang) {
  let m = cache.get(lang);
  if (!m) {
    const set = pagesFor(lang);
    m = new Map(FAMILIES.map((f) => [f, all.get(f)!.filter((x) => set.has(x.h))]));
    cache.set(lang, m);
  }
  return m;
}

type T = (key: string, vars?: Record<string, string | number>) => string;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function famHeading(t: T, lang: Lang, f: Fam) {
  const s = cap(t('fam.h1', { family: t('fam.' + f) }));
  return lang === 'fr' ? s.replace(/ de ([aeiouéè])/i, " d'$1") : s;
}
export function famText(t: T, lang: Lang, key: string, f: Fam, n: number) {
  const s = t(key, { family: t('fam.' + f), n, h1: famHeading(t, lang, f) });
  return lang === 'fr' ? s.replace(/ de ([aeiouéè])/gi, " d'$1") : s;
}
