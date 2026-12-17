// Language list, URLs and number formatting. Safe to import in browser code (no text packs).
export const LANGS = ['en', 'ru', 'es', 'de', 'fr', 'pt', 'it', 'pl', 'uk', 'tr', 'id', 'ja', 'zh', 'ko'] as const;
export type Lang = (typeof LANGS)[number];
// Languages that get all 5,087 color pages; the rest get the top set to stay under the GitHub Pages size limit.
export const FULL_LANGS: Lang[] = ['en', 'ru'];
export const LANG_META: Record<Lang, { name: string; hreflang: string; og: string; comma: boolean }> = {
  en: { name: 'English', hreflang: 'en', og: 'en_US', comma: false },
  ru: { name: 'Русский', hreflang: 'ru', og: 'ru_RU', comma: true },
  es: { name: 'Español', hreflang: 'es', og: 'es_ES', comma: true },
  de: { name: 'Deutsch', hreflang: 'de', og: 'de_DE', comma: true },
  fr: { name: 'Français', hreflang: 'fr', og: 'fr_FR', comma: true },
  pt: { name: 'Português', hreflang: 'pt', og: 'pt_BR', comma: true },
  it: { name: 'Italiano', hreflang: 'it', og: 'it_IT', comma: true },
  pl: { name: 'Polski', hreflang: 'pl', og: 'pl_PL', comma: true },
  uk: { name: 'Українська', hreflang: 'uk', og: 'uk_UA', comma: true },
  tr: { name: 'Türkçe', hreflang: 'tr', og: 'tr_TR', comma: true },
  id: { name: 'Bahasa Indonesia', hreflang: 'id', og: 'id_ID', comma: true },
  ja: { name: '日本語', hreflang: 'ja', og: 'ja_JP', comma: false },
  zh: { name: '简体中文', hreflang: 'zh-Hans', og: 'zh_CN', comma: false },
  ko: { name: '한국어', hreflang: 'ko', og: 'ko_KR', comma: false },
};

export const num = (lang: Lang, n: number, d = 2) => {
  const s = n.toFixed(d);
  return LANG_META[lang].comma ? s.replace('.', ',') : s;
};

const rawBase = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const BASE = rawBase;
// Builds a link to a route in a language. `path` has no leading slash, e.g. 'color/ff0000/'.
export function href(lang: Lang, path = '') {
  return BASE + (lang === 'en' ? '' : lang + '/') + path;
}
// Path inside the site, without base and language prefix.
export function routeOf(pathname: string) {
  let p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, '');
  const first = p.split('/')[0];
  if ((LANGS as readonly string[]).includes(first) && first !== 'en') p = p.slice(first.length).replace(/^\//, '');
  return p;
}
