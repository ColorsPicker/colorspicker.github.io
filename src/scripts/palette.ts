import * as C from '../lib/color';
import { $, reduced, strings, copy, download, loadNames, paletteCss, paletteJson, paletteSvg, palettePng, route } from './ui';

type Col = { hex: string; locked: boolean };
const ICON = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22a10 10 0 1 1 10-10c0 3-2 4-4 4h-2a2 2 0 0 0-1 3.7A2 2 0 0 1 12 22z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="12" cy="7" r="1.2"/><circle cx="16.5" cy="10.5" r="1.2"/></svg>',
  drag: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};
const OFFSETS: Record<string, number[]> = {
  analogous: [-40, -20, 0, 20, 40], complementary: [0, 180], split: [0, 150, 210], triadic: [0, 120, 240], tetradic: [0, 90, 180, 270], monochromatic: [0],
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function initPalette() {
  const T = strings();
  let cols: Col[] = [];
  const past: string[] = [], future: string[] = [];
  let names: C.Named[] = [];
  const el = $('#pg');
  const mode = $<HTMLSelectElement>('#pg-mode');

  const snapshot = () => JSON.stringify(cols);
  const commit = () => { past.push(snapshot()); if (past.length > 100) past.shift(); future.length = 0; };

  function generate() {
    commit();
    const m = mode.value;
    const base = cols.find((c) => c.locked);
    const b = base ? C.rgbToHsl(C.parseHex(base.hex)!) : { h: rand(0, 360), s: rand(45, 85), l: rand(40, 65) };
    const n = cols.length;
    const lights = Array.from({ length: n }, (_, i) => 22 + (i * 66) / Math.max(1, n - 1));
    cols = cols.map((c, i) => {
      if (c.locked) return c;
      let rgb: C.RGB;
      if (m === 'random') rgb = C.hslToRgb(rand(0, 360), rand(35, 90), rand(22, 85));
      else {
        const off = OFFSETS[m];
        const h = b.h + off[i % off.length] + rand(-6, 6);
        const s = C.clamp(b.s + rand(-18, 12), 15, 95);
        const l = m === 'monochromatic' ? lights[i] : C.clamp(lights[(i * 3) % n] + rand(-8, 8), 18, 88);
        rgb = C.hslToRgb(h, s, l);
      }
      return { hex: C.toHex(rgb), locked: false };
    });
    render();
  }

  let shown: string[] = [];
  function render() {
    const prev = shown;
    shown = cols.map((c) => c.hex);
    el.innerHTML = cols
      .map((c, i) => {
        const rgb = C.parseHex(c.hex)!;
        const on = C.toHex(C.readableOn(rgb));
        const nm = names.length ? C.nearestNames(rgb, names, 1)[0][1] : '';
        return `<div class="pg-col${c.locked ? ' locked' : ''}" style="--c:${c.hex};--on:${on}" data-i="${i}">
          <div class="pg-tools">
            <button type="button" class="lock-btn" data-act="lock" aria-pressed="${c.locked}" title="${c.locked ? T['palette.unlock'] : T['palette.lock']}" aria-label="${c.locked ? T['palette.unlock'] : T['palette.lock']}">${c.locked ? ICON.lock : ICON.unlock}</button>
            <button type="button" data-copy="${c.hex}" title="${T['common.copy']}" aria-label="${T['common.copy']}">${ICON.copy}</button>
            <label title="${T['palette.edit']}">${ICON.edit}<input type="color" value="${c.hex}" data-act="edit" aria-label="${T['palette.edit']}"></label>
            <a href="${route('color/#' + c.hex.slice(1))}" title="${T['common.colorPage']}" aria-label="${T['common.colorPage']}" style="width:38px;height:38px;display:grid;place-items:center;border-radius:8px">${ICON.page}</a>
            ${cols.length > 2 ? `<button type="button" data-act="remove" title="${T['palette.remove']}" aria-label="${T['palette.remove']}">${ICON.trash}</button>` : ''}
            <button type="button" draggable="true" data-act="drag" aria-hidden="true" tabindex="-1" style="cursor:grab">${ICON.drag}</button>
          </div>
          <button type="button" class="hex" data-copy="${c.hex}">${c.hex.slice(1).toUpperCase()}</button>
          <span class="nm">${nm}</span>
        </div>`;
      })
      .join('');
    if (!reduced() && prev.length === cols.length) {
      el.querySelectorAll<HTMLElement>('.pg-col').forEach((col, i) => {
        if (prev[i] !== cols[i].hex) col.animate([{ backgroundColor: prev[i] }, { backgroundColor: cols[i].hex }], { duration: 380, delay: i * 45, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
      });
    }
    history.replaceState(null, '', '#' + cols.map((c) => c.hex.slice(1)).join('-'));
    $<HTMLButtonElement>('#pg-undo').disabled = !past.length;
    $<HTMLButtonElement>('#pg-redo').disabled = !future.length;
    $<HTMLButtonElement>('#pg-add').disabled = cols.length >= 10;
  }

  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const i = +b.closest<HTMLElement>('.pg-col')!.dataset.i!;
    if (b.dataset.act === 'lock') { commit(); cols[i].locked = !cols[i].locked; render(); }
    if (b.dataset.act === 'remove') { commit(); cols.splice(i, 1); render(); }
  });
  el.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.dataset.act !== 'edit') return;
    const i = +inp.closest<HTMLElement>('.pg-col')!.dataset.i!;
    commit(); cols[i] = { hex: inp.value, locked: true }; render();
  });
  // Drag to reorder
  let dragFrom = -1;
  el.addEventListener('dragstart', (e) => {
    const col = (e.target as HTMLElement).closest<HTMLElement>('.pg-col');
    if (!col) return;
    dragFrom = +col.dataset.i!;
    col.classList.add('dragging');
    e.dataTransfer!.effectAllowed = 'move';
    e.dataTransfer!.setDragImage(col, 20, 20);
  });
  el.addEventListener('dragover', (e) => e.preventDefault());
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    const col = (e.target as HTMLElement).closest<HTMLElement>('.pg-col');
    if (!col || dragFrom < 0) return;
    const to = +col.dataset.i!;
    if (to !== dragFrom) { commit(); const [m] = cols.splice(dragFrom, 1); cols.splice(to, 0, m); }
    dragFrom = -1; render();
  });
  el.addEventListener('dragend', () => { dragFrom = -1; render(); });

  const undo = () => { if (!past.length) return; future.push(snapshot()); cols = JSON.parse(past.pop()!); render(); };
  const redo = () => { if (!future.length) return; past.push(snapshot()); cols = JSON.parse(future.pop()!); render(); };
  $('#pg-gen').addEventListener('click', generate);
  $('#pg-undo').addEventListener('click', undo);
  $('#pg-redo').addEventListener('click', redo);
  $('#pg-add').addEventListener('click', () => {
    if (cols.length >= 10) return;
    commit();
    const last = C.parseHex(cols[cols.length - 1].hex)!;
    const h = C.rgbToHsl(last);
    cols.push({ hex: C.toHex(C.hslToRgb(h.h + 25, h.s, C.clamp(h.l + (h.l > 50 ? -20 : 20), 10, 90))), locked: false });
    render();
  });
  $('#pg-share').addEventListener('click', () => copy(location.href));
  mode.addEventListener('change', generate);
  document.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement).tagName;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
    if (e.code === 'Space' && !(e.target as HTMLElement).closest('button,a')) { e.preventDefault(); generate(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  });

  const menu = $('#pg-export');
  menu.querySelector('button')!.addEventListener('click', () => menu.classList.toggle('open'));
  document.addEventListener('click', (e) => { if (!menu.contains(e.target as Node)) menu.classList.remove('open'); });
  menu.querySelectorAll<HTMLButtonElement>('[data-ex]').forEach((b) =>
    b.addEventListener('click', async () => {
      menu.classList.remove('open');
      const hx = cols.map((c) => c.hex);
      const ex = b.dataset.ex;
      if (ex === 'png') download('palette.png', await palettePng(hx));
      if (ex === 'svg') download('palette.svg', paletteSvg(hx), 'image/svg+xml');
      if (ex === 'css') download('palette.css', paletteCss(hx), 'text/css');
      if (ex === 'json') download('palette.json', paletteJson(hx), 'application/json');
    }),
  );

  // Start from the URL (#hex-hex-…) or a fresh palette.
  const fromUrl = location.hash.slice(1).split('-').map((h) => C.normHex(h)).filter(Boolean) as string[];
  if (fromUrl.length >= 2) { cols = fromUrl.slice(0, 10).map((hex) => ({ hex, locked: false })); render(); }
  else { cols = Array.from({ length: 5 }, () => ({ hex: '#888888', locked: false })); generate(); past.length = 0; render(); }
  loadNames().then((n) => { names = n; render(); });
}
