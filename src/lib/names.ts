import raw from '../data/colors.json';
import type { Named } from './color';
import { FULL_LANGS, type Lang } from './i18n-core';

type Row = { n: string; h: string; t?: number };
export const NAMES: Named[] = (raw as Row[]).map((c) => [c.h, c.n]);
export const NAMED = new Set(NAMES.map((n) => n[0]));
export const TOP = new Set((raw as Row[]).filter((c) => c.t).map((c) => c.h));
export const NAME_MAP = new Map(NAMES);
// Hex codes that have a prebuilt page in this language.
export const pagesFor = (lang: Lang) => (FULL_LANGS.includes(lang) ? NAMED : TOP);
