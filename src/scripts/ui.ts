export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll(sel)] as T[];
export const BASE = document.body.dataset.base || '/';
import type { Lang } from '../lib/i18n-core';
export const LANG = (document.body.dataset.lang || 'en') as Lang;
export const route = (path: string) => BASE + (LANG === 'en' ? '' : LANG + '/') + path;

let timer = 0;
export function toast(msg: string) {
  const el = $('.toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove('on'), 1600);
}
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  toast(`${document.body.dataset.copied}: ${text.length > 40 ? text.slice(0, 40) + '…' : text}`);
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Swaps a Copy button's label to "Copied" for a moment.
export function confirmCopy(b: HTMLElement) {
  if (!b.matches('button.copy:not(.btn)')) return;
  const label = b.dataset.label ?? b.textContent ?? '';
  b.dataset.label = label;
  b.textContent = '✓ ' + document.body.dataset.copied;
  b.classList.add('done');
  clearTimeout(+(b.dataset.t || 0));
  b.dataset.t = String(window.setTimeout(() => { b.textContent = label; b.classList.remove('done'); }, 1200));
}
export function initCopy() {
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-copy]');
    if (b) { e.preventDefault(); copy(b.dataset.copy!); confirmCopy(b); }
  });
}
export function strings(): Record<string, string> {
  const el = document.getElementById('t');
  return el ? JSON.parse(el.textContent || '{}') : {};
}
export function download(name: string, data: Blob | string, type = 'text/plain') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
let namesPromise: Promise<[string, string, number?][]> | null = null;
export function loadNames() {
  return (namesPromise ??= fetch(BASE + 'colors.json').then((r) => r.json()));
}
// Exports for a list of hex colors.
export function paletteCss(hexes: string[]) {
  return ':root {\n' + hexes.map((h, i) => `  --color-${i + 1}: ${h};`).join('\n') + '\n}\n';
}
export function paletteJson(hexes: string[]) {
  return JSON.stringify(hexes, null, 2);
}
export function paletteSvg(hexes: string[]) {
  const w = 120 * hexes.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="160" viewBox="0 0 ${w} 160">` +
    hexes.map((h, i) => `<rect x="${i * 120}" width="120" height="120" fill="${h}"/><text x="${i * 120 + 10}" y="146" font-family="sans-serif" font-size="16" fill="#1c2230">${h}</text>`).join('') + '</svg>';
}
export function palettePng(hexes: string[]): Promise<Blob> {
  const cv = document.createElement('canvas');
  cv.width = 200 * hexes.length; cv.height = 260;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  hexes.forEach((h, i) => {
    g.fillStyle = h; g.fillRect(i * 200, 0, 200, 200);
    g.fillStyle = '#1c2230'; g.font = '600 22px sans-serif'; g.fillText(h.toUpperCase(), i * 200 + 16, 240);
  });
  return new Promise((res) => cv.toBlob((b) => res(b!), 'image/png'));
}
