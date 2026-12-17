// Renders the body of a color page as an HTML string. Used at build time for the
// named-color pages and in the browser for any other color (color/#rrggbb).
import * as C from './color';
import { href, num, type Lang } from './i18n-core';

export type T = (key: string, vars?: Record<string, string | number>) => string;
// Builds a translator from a plain dictionary (used in the browser).
export const tFrom = (d: Record<string, string>): T => (key, vars = {}) =>
  (d[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
import { faqHtml } from './faq';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function colorLink(lang: Lang, hex: string, named: Set<string>) {
  const h = hex.replace('#', '').toLowerCase();
  return named.has(h) ? href(lang, `color/${h}/`) : href(lang, `color/#${h}`);
}

export function chip(lang: Lang, c: C.RGB, named: Set<string>, label?: string) {
  const hex = C.toHex(c);
  return `<a class="chip" href="${colorLink(lang, hex, named)}" style="--c:${hex}"><span class="chip-c"></span><span class="chip-l">${esc(label ?? hex)}</span></a>`;
}

// Label for the link to a color's family page (same text as that page's h1).
export function famLabel(t: T, lang: Lang, fam: string) {
  const s = t('fam.h1', { family: t('fam.' + fam) });
  const out = s.charAt(0).toUpperCase() + s.slice(1);
  return lang === 'fr' ? out.replace(/ de ([aeiouéè])/i, " d'$1") : out;
}

export function colorPageTitle(t: T, hex: string, name: string) {
  return t('color.metaTitle', { name, hex: hex.toUpperCase() });
}
export function colorPageDescription(t: T, hex: string, name: string) {
  return t('color.meta', { name, hex: hex.toUpperCase() });
}

export function renderColorPage(t: T, lang: Lang, hexIn: string, names: C.Named[], named: Set<string>, nameMap: Map<string, string>) {
  const c = C.parseHex(hexIn)!;
  const hex = C.toHex(c);
  const h6 = hex.slice(1);
  const ownName = nameMap.get(h6);
  const near = C.nearestNames(c, names, 13).filter((n) => n[0] !== h6).slice(0, 12);
  const name = ownName ?? near[0]?.[1] ?? hex;
  const f = C.formats(c);
  const hsl = C.rgbToHsl(c);
  const W = { r: 255, g: 255, b: 255 }, K = { r: 0, g: 0, b: 0 };
  const on = C.readableOn(c);
  const fam = C.family(c);
  const lum = C.luminance(c);
  const cw = C.contrastRatio(c, W), cb = C.contrastRatio(c, K);
  const fmt = (n: number) => num(lang, n);

  const rows = (Object.keys(f) as C.FormatKey[])
    .map((k) => `<tr><th scope="row">${k.toUpperCase()}</th><td><code>${f[k]}</code></td><td><button class="copy" type="button" data-copy="${f[k]}">${t('common.copy')}</button></td></tr>`)
    .join('');

  const strip = (list: C.RGB[]) => `<div class="strip">${list.map((x) => chip(lang, x, named)).join('')}</div>`;

  const harm = C.HARMONIES.map((k) => {
    const cols = C.harmony(c, k);
    const link = href(lang, 'palette-generator/#' + cols.map((x) => C.toHex(x).slice(1)).join('-'));
    return `<div class="harm"><h3><a href="${link}">${t(('h.' + k) )}</a></h3>${strip(cols)}</div>`;
  }).join('');

  const contrastCell = (fg: C.RGB, bg: C.RGB, label: string) => {
    const r = C.contrastRatio(fg, bg), lc = C.apca(fg, bg);
    const pass = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA Large' : '—';
    const link = href(lang, `contrast-checker/#${C.toHex(fg).slice(1)}-${C.toHex(bg).slice(1)}`);
    return `<a class="ctile" href="${link}" style="color:${C.toHex(fg)};background:${C.toHex(bg)}"><span class="ctile-s">Aa</span><span class="ctile-l">${label}</span><span class="ctile-v">${fmt(r)}:1 · ${pass} · Lc ${Math.round(lc)}</span></a>`;
  };

  const blind = C.CVDS.map((k) => {
    const s = C.simulate(c, k);
    return `<figure class="cvd"><span class="cvd-c" style="background:${C.toHex(s)}"></span><figcaption><b>${t(('cvd.' + k) )}</b><span>${C.toHex(s)} · ${C.similarity(c, s)}% ${t('blind.similarity')}</span></figcaption></figure>`;
  }).join('');

  const r255 = (n: number) => Math.round(n);
  const hexU = h6.toUpperCase();
  const snippets: [string, string][] = [
    ['CSS', `color: ${hex};\nbackground-color: ${f.rgb};\n--brand: ${f.oklch};`],
    ['Tailwind', `<div class="bg-[${hex}] text-[${C.toHex(on)}]">`],
    ['SCSS', `$color: ${hex};`],
    ['SwiftUI', `Color(red: ${(c.r / 255).toFixed(3)}, green: ${(c.g / 255).toFixed(3)}, blue: ${(c.b / 255).toFixed(3)})`],
    ['Android', `Color(0xFF${hexU})`],
    ['Flutter', `const Color(0xFF${hexU})`],
  ];
  const code = snippets
    .map(([k, v]) => `<div class="snip"><div class="snip-h"><span>${k}</span><button class="copy" type="button" data-copy="${esc(v)}">${t('common.copy')}</button></div><pre><code>${esc(v)}</code></pre></div>`)
    .join('');

  const light = hsl.l < 35 ? 'dark' : hsl.l > 70 ? 'light' : 'mid';
  const sat = hsl.s < 30 ? 'muted' : hsl.s > 70 ? 'vivid' : 'mid';
  const about = t('desc.body', {
    name: esc(name), hex, light: t(('desc.light.' + light) ), sat: t(('desc.sat.' + sat) ), family: t(('fam.' + fam) ),
    r: r255(c.r), g: r255(c.g), b: r255(c.b), h: r255(hsl.h), lum: fmt(lum),
    textTone: t(on.r ? 'desc.textWhite' : 'desc.textBlack'),
  });
  const [, comp] = C.harmony(c, 'complementary');
  const [an1, , an2] = C.harmony(c, 'analogous');
  const faq: [string, string][] = [
    [t('faq.q1', { hex }), t('faq.a1', { hex, rgb: f.rgb, hsl: f.hsl, cmyk: f.cmyk })],
    [t('faq.q2', { name: esc(name) }), t('faq.a2', { comp: C.toHex(comp), an1: C.toHex(an1), an2: C.toHex(an2) })],
    [t('faq.q3', { name: esc(name) }), t('faq.a3', { cw: fmt(cw), cb: fmt(cb) })],
  ];

  const similar = near.map(([h, n]) => chip(lang, C.parseHex(h)!, named, n)).join('');
  const heroSub = ownName ? hex.toUpperCase() : (near[0] ? `${hex.toUpperCase()} · ≈ ${esc(near[0][1])}` : hex.toUpperCase());

  return `
<section class="cp-hero" style="--c:${hex};--on:${C.toHex(on)}">
  <div class="cp-slab">
    <h1>${esc(ownName ?? hex.toUpperCase())}</h1>
    <p class="cp-sub">${heroSub}</p>
    <a class="cp-fam" href="${href(lang, `colors/${fam}/`)}">${famLabel(t, lang, fam)}</a>
  </div>
  <div class="cp-actions">
    <button class="btn copy" type="button" data-copy="${hex}">${t('common.copy')} ${hex}</button>
    <a class="btn ghost" href="${href(lang, `contrast-checker/#${h6}-ffffff`)}">${t('common.checkContrast')}</a>
    <a class="btn ghost" href="${href(lang, `palette-generator/#${C.harmony(c, 'analogous').concat(C.harmony(c, 'complementary').slice(1)).map((x) => C.toHex(x).slice(1)).join('-')}`)}">${t('common.openGenerator')}</a>
  </div>
</section>
<div class="cp-grid">
  <section class="panel"><h2>${t('color.formats')}</h2><table class="formats">${rows}</table></section>
  <section class="panel"><h2>${t('color.about')}</h2><p>${about}</p>
    <h2>${t('color.contrast')}</h2>
    <div class="ctiles">${contrastCell(c, W, t('color.onWhite'))}${contrastCell(c, K, t('color.onBlack'))}${contrastCell(W, c, t('color.whiteOn'))}${contrastCell(K, c, t('color.blackOn'))}</div>
  </section>
</div>
<section class="panel"><h2>${t('color.tints')}</h2>${strip(C.tints(c))}<h2>${t('color.shades')}</h2>${strip(C.shades(c))}</section>
<section class="panel"><h2>${t('color.harmonies')}</h2><div class="harms">${harm}</div></section>
<section class="panel"><h2>${t('color.blind')}</h2><div class="cvds">${blind}</div></section>
<section class="panel"><h2>${t('color.code')}</h2><div class="snips">${code}</div></section>
${similar ? `<section class="panel"><h2>${t('color.similar')}</h2><div class="strip wrap">${similar}</div></section>` : ''}
<section class="panel faq"><h2>${t('color.faq')}</h2>${faqHtml(faq)}</section>
`;
}

export function faqJsonLd(t: T, lang: Lang, hexIn: string, name: string) {
  const c = C.parseHex(hexIn)!;
  const hex = C.toHex(c), f = C.formats(c);
  const W = { r: 255, g: 255, b: 255 }, K = { r: 0, g: 0, b: 0 };
  const fmt = (n: number) => num(lang, n);
  const [, comp] = C.harmony(c, 'complementary');
  const [an1, , an2] = C.harmony(c, 'analogous');
  const qa = [
    [t('faq.q1', { hex }), t('faq.a1', { hex, rgb: f.rgb, hsl: f.hsl, cmyk: f.cmyk })],
    [t('faq.q2', { name }), t('faq.a2', { comp: C.toHex(comp), an1: C.toHex(an1), an2: C.toHex(an2) })],
    [t('faq.q3', { name }), t('faq.a3', { cw: fmt(C.contrastRatio(c, W)), cb: fmt(C.contrastRatio(c, K)) })],
  ];
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }).replace(/</g, '\\u003c');
}
