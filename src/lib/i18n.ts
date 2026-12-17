import type { Pack, Tool, Conv, Block } from '../i18n/types';
import enPack from '../i18n/en.json';
import ruPack from '../i18n/ru.json';
import esPack from '../i18n/es.json';
import dePack from '../i18n/de.json';
import frPack from '../i18n/fr.json';
import ptPack from '../i18n/pt.json';
import itPack from '../i18n/it.json';
import plPack from '../i18n/pl.json';
import ukPack from '../i18n/uk.json';
import trPack from '../i18n/tr.json';
import idPack from '../i18n/id.json';
import jaPack from '../i18n/ja.json';
import zhPack from '../i18n/zh.json';
import koPack from '../i18n/ko.json';

import { LANGS, type Lang } from './i18n-core';
export * from './i18n-core';

type Dict = typeof enPack.ui;
export type Key = keyof Dict;
const PACKS = { en: enPack, ru: ruPack, es: esPack, de: dePack, fr: frPack, pt: ptPack, it: itPack, pl: plPack, uk: ukPack, tr: trPack, id: idPack, ja: jaPack, zh: zhPack, ko: koPack } as unknown as Record<Lang, Pack<Partial<Dict>>>;
// Missing keys fall back to English.
export const dicts = Object.fromEntries(LANGS.map((l) => [l, { ...enPack.ui, ...PACKS[l].ui }])) as Record<Lang, Dict>;
export const contentOf = (lang: Lang, tool: Tool): Block => PACKS[lang].content?.[tool] ?? (enPack.content as Record<Tool, Block>)[tool];
export const formulaOf = (lang: Lang, from: Conv, to: Conv) => [
  PACKS[lang].toRgb?.[from] ?? enPack.toRgb[from],
  PACKS[lang].fromRgb?.[to] ?? enPack.fromRgb[to],
];
export function useT(lang: Lang) {
  return (key: Key, vars: Record<string, string | number> = {}) =>
    dicts[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
// Subset of the dictionary for a client script, serialized into the page.
export function pick(lang: Lang, prefixes: string[]) {
  const d = dicts[lang] as Record<string, string>;
  return Object.fromEntries(Object.entries(d).filter(([k]) => prefixes.some((p) => k.startsWith(p))));
}

