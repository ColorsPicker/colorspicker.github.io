import { NAMES, pagesFor } from './names';
import { PAIRS } from './convert';
import { FAMILIES } from './families';
import type { Lang } from './i18n-core';

export const TOOL_ROUTES = ['', 'color-picker/', 'palette-generator/', 'contrast-checker/', 'convert/', 'color-blindness-simulator/', 'color/', ...PAIRS.map(([a, b]) => `convert/${a}-to-${b}/`), 'colors/', ...FAMILIES.map((f) => `colors/${f}/`)];
export const routesFor = (lang: Lang) => [...TOOL_ROUTES, ...(lang === 'en' || lang === 'ru' ? ['privacy/'] : []), ...NAMES.filter(([h]) => pagesFor(lang).has(h)).map(([h]) => `color/${h}/`)];
export const BUILT = new Date().toISOString().slice(0, 10);
export const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, { headers: { 'Content-Type': 'application/xml' } });
