import * as C from '../lib/color';
import { $, $$, route, strings, copy, loadNames } from './ui';

type State = { h: number; s: number; v: number; a: number }; // h 0-360, s/v 0-100, a 0-1
const HKEY = 'cp.history';

const a2 = (a: number) => Math.round(a * 100) / 100;
const hexA = (a: number) => Math.round(a * 255).toString(16).padStart(2, '0');

// Reads an alpha value from text like "#rrggbbaa", "rgba(…, 0.5)", "rgb(… / 50%)", "hsla(…, .5)".
function parseAlpha(text: string): number | null {
  const s = text.trim().toLowerCase();
  const hx = s.replace(/^#/, '');
  if (/^[0-9a-f]{8}$/.test(hx)) return parseInt(hx.slice(6), 16) / 255;
  if (/^[0-9a-f]{4}$/.test(hx)) return parseInt(hx[3] + hx[3], 16) / 255;
  const slash = s.match(/\/\s*(-?\d*\.?\d+)(%?)/);
  if (slash) return C.clamp(+slash[1] / (slash[2] ? 100 : 1));
  const m = s.match(/^(rgba|hsla)\s*\(([^)]*)\)/);
  if (m) {
    const parts = m[2].split(',');
    if (parts.length === 4) { const p = parts[3].trim(); return C.clamp(parseFloat(p) / (p.endsWith('%') ? 100 : 1)); }
  }
  return null;
}

export function initColorPicker() {
  const T = strings();
  const sv = $('#cpk-sv'), thumb = $('#cpk-thumb');
  const hue = $<HTMLInputElement>('#cpk-hue'), alpha = $<HTMLInputElement>('#cpk-alpha');
  const fields = $$<HTMLInputElement>('[data-f]');
  let st: State = { h: 196, s: 81, v: 75, a: 1 };
  let names: C.Named[] = [];
  let editing: HTMLInputElement | null = null;

  const rgbOf = (x: State) => {
    const c = C.hsvToRgb(x.h, x.s, x.v);
    return { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) };
  };

  function values(x: State): Record<string, string> {
    const c = rgbOf(x);
    const f = C.formats(c);
    const hsl = C.rgbToHsl(c);
    const R = Math.round;
    const op = x.a < 1;
    return {
      hex: op ? f.hex + hexA(x.a) : f.hex,
      rgb: op ? `rgba(${c.r}, ${c.g}, ${c.b}, ${a2(x.a)})` : f.rgb,
      hsl: op ? `hsla(${R(hsl.h)}, ${R(hsl.s)}%, ${R(hsl.l)}%, ${a2(x.a)})` : f.hsl,
      hsv: `hsv(${R(x.h)}, ${R(x.s)}%, ${R(x.v)}%)`,
      cmyk: f.cmyk,
      oklch: op ? f.oklch.replace(')', ` / ${a2(x.a)})`) : f.oklch,
    };
  }

  function render(saveHash = true) {
    const c = rgbOf(st);
    const hex = C.toHex(c);
    const pure = C.toHex(C.hsvToRgb(st.h, 100, 100));
    sv.style.setProperty('--hue', pure);
    thumb.style.left = st.s + '%';
    thumb.style.top = 100 - st.v + '%';
    thumb.style.setProperty('--c', hex);
    sv.setAttribute('aria-valuetext', `${Math.round(st.s)}%, ${Math.round(st.v)}%`);
    hue.value = String(Math.round(st.h));
    alpha.value = String(Math.round(st.a * 100));
    alpha.style.setProperty('--c', hex);
    $('#cpk-swatch').style.setProperty('--c', `rgb(${c.r} ${c.g} ${c.b} / ${st.a})`);
    document.documentElement.style.setProperty('--pick', hex);
    const v = values(st);
    fields.forEach((el) => { if (el !== editing) { el.value = v[el.dataset.f!]; el.classList.remove('bad'); } });
    const h6 = hex.slice(1);
    $<HTMLAnchorElement>('#cpk-page').href = route('color/#' + h6);
    $<HTMLAnchorElement>('#cpk-contrast').href = route(`contrast-checker/#${h6}-ffffff`);
    $<HTMLAnchorElement>('#cpk-gen').href = route('palette-generator/#' + C.harmony(c, 'analogous').concat(C.harmony(c, 'complementary').slice(1)).map((x) => C.toHex(x).slice(1)).join('-'));
    if (names.length) {
      const [n] = C.nearestNames(c, names, 1);
      $('#cpk-name').textContent = (n[0] === h6 ? '' : '≈ ') + n[1];
    }
    // Lighter and darker steps; clicking one selects it.
    const steps = [...C.tints(c).slice(0, 5).reverse(), c, ...C.shades(c).slice(0, 5)];
    $('#cpk-scale').innerHTML = steps
      .map((x) => { const hx = C.toHex(x); return `<button type="button" class="scale-step${hx === hex ? ' cur' : ''}" style="--c:${hx};--on:${C.toHex(C.readableOn(x))}" data-set="${hx}" title="${hx}"><span>${hx.slice(1)}</span></button>`; })
      .join('');
    if (saveHash) history.replaceState(null, '', '#' + v.hex.slice(1));
  }

  function setRgb(c: C.RGB, a = st.a) {
    const hsv = C.rgbToHsv(c);
    // Keep the current hue for grays, where hue is undefined.
    st = { h: hsv.s < 0.5 || hsv.v < 0.5 ? st.h : hsv.h, s: hsv.s, v: hsv.v, a };
    render();
  }

  // History
  const getHist = (): string[] => { try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { return []; } };
  const renderHist = () => {
    $('#cpk-history').innerHTML = getHist().map((h) => `<button class="chip" type="button" data-set="${h}" style="--c:${h}"><span class="chip-c"></span><span class="chip-l">${h.toUpperCase()}</span></button>`).join('');
  };
  let histTimer = 0;
  const remember = () => {
    clearTimeout(histTimer);
    histTimer = window.setTimeout(() => {
      const hex = C.toHex(rgbOf(st));
      const list = [hex, ...getHist().filter((h) => h !== hex)].slice(0, 16);
      localStorage.setItem(HKEY, JSON.stringify(list));
      renderHist();
    }, 600);
  };

  // Saturation and value area
  const fromPointer = (e: PointerEvent) => {
    const r = sv.getBoundingClientRect();
    st.s = C.clamp((e.clientX - r.left) / r.width) * 100;
    st.v = 100 - C.clamp((e.clientY - r.top) / r.height) * 100;
    render(false);
  };
  sv.addEventListener('pointerdown', (e) => { sv.setPointerCapture(e.pointerId); sv.classList.add('dragging'); fromPointer(e); });
  sv.addEventListener('pointermove', (e) => { if (sv.hasPointerCapture(e.pointerId)) fromPointer(e); });
  sv.addEventListener('pointerup', () => { sv.classList.remove('dragging'); render(); remember(); });
  sv.addEventListener('keydown', (e) => {
    const d = e.shiftKey ? 10 : 1;
    const mv: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    if (!mv[e.key]) return;
    e.preventDefault();
    st.s = C.clamp(st.s + mv[e.key][0], 0, 100);
    st.v = C.clamp(st.v + mv[e.key][1], 0, 100);
    render(); remember();
  });
  hue.addEventListener('input', () => { st.h = +hue.value; render(false); });
  alpha.addEventListener('input', () => { st.a = +alpha.value / 100; render(false); });
  [hue, alpha].forEach((el) => el.addEventListener('change', () => { render(); remember(); }));

  // Editable fields
  fields.forEach((el) => {
    el.addEventListener('focus', () => (editing = el));
    el.addEventListener('blur', () => { editing = null; render(); });
    el.addEventListener('input', () => {
      const kind = el.dataset.f as 'hex' | 'rgb' | 'hsl' | 'hsv' | 'cmyk';
      const c = C.parseAny(el.value, kind);
      el.classList.toggle('bad', !c);
      el.title = c ? '' : T['cp.invalid'];
      if (!c) return;
      const a = kind === 'hex' || kind === 'rgb' || kind === 'hsl' ? parseAlpha(el.value) ?? 1 : st.a;
      if (kind === 'hsv') {
        const n = (el.value.match(/-?\d*\.?\d+/g) || []).map(Number);
        st = { h: C.clamp(n[0], 0, 360), s: C.clamp(n[1], 0, 100), v: C.clamp(n[2], 0, 100), a: st.a };
        render();
      } else setRgb(c, a);
      remember();
    });
  });
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-copyf], [data-set]');
    if (!b) return;
    if (b.dataset.copyf) copy(values(st)[b.dataset.copyf]);
    if (b.dataset.set) { setRgb(C.parseHex(b.dataset.set)!, 1); remember(); }
  });

  // Eyedropper for the whole screen (Chromium browsers on desktop)
  const eye = $<HTMLButtonElement>('#cpk-eye');
  const ED = (window as any).EyeDropper;
  if (!ED) { eye.disabled = true; $('#cpk-eye-no').hidden = false; }
  eye.addEventListener('click', async () => {
    try {
      const res = await new ED().open();
      setRgb(C.parseHex(res.sRGBHex) ?? C.parseAny(res.sRGBHex)!, 1);
      remember();
    } catch { /* closed with Esc */ }
  });

  // Start from the address (#rrggbb or #rrggbbaa), otherwise the last used color.
  const fromHash = location.hash.slice(1);
  const start = C.parseHex(fromHash) ? fromHash : getHist()[0]?.slice(1);
  if (start && C.parseHex(start)) setRgb(C.parseHex(start)!, parseAlpha(start) ?? 1);
  else render();
  renderHist();
  loadNames().then((n) => { names = n; render(false); });
}
