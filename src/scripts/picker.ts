import * as C from '../lib/color';
import { FULL_LANGS } from '../lib/i18n-core';
import { $, LANG, route, reduced, strings, loadNames, copy, download, paletteCss, paletteJson, paletteSvg, palettePng } from './ui';
import { initImageInput, drawToCanvas } from './imageinput';

export function initPicker() {
  const T = strings();
  const canvas = $<HTMLCanvasElement>('#pk-canvas');
  const loupe = $<HTMLCanvasElement>('#pk-loupe');
  const stage = $('#pk-stage');
  const lg = loupe.getContext('2d')!;
  let data: ImageData | null = null;
  let cur = { x: 0, y: 0 };
  let picked: C.RGB = { r: 47, g: 91, b: 234 };
  let names: C.Named[] = [];
  let palette: string[] = [];

  const at = (x: number, y: number): C.RGB => {
    const i = (y * data!.width + x) * 4;
    return { r: data!.data[i], g: data!.data[i + 1], b: data!.data[i + 2] };
  };

  function showPicked(c: C.RGB) {
    picked = c;
    const hex = C.toHex(c);
    const slab = $('#pk-slab');
    const wash = slab.querySelector<HTMLElement>('.wash')!;
    const finish = () => { slab.style.setProperty('--c', hex); wash.classList.remove('go'); };
    slab.style.setProperty('--on', C.toHex(C.readableOn(c)));
    if (reduced()) finish();
    else {
      wash.classList.remove('go');
      wash.style.setProperty('--w', hex);
      void wash.offsetWidth;
      wash.classList.add('go');
      wash.onanimationend = finish;
    }
    const hx = $('#pk-hex');
    hx.classList.remove('tick'); void hx.offsetWidth; hx.classList.add('tick');
    document.documentElement.style.setProperty('--pick', hex);
    $('#pk-hex').textContent = hex.toUpperCase();
    const f = C.formats(c);
    $('#pk-vals').innerHTML = (['hex', 'rgb', 'hsl', 'cmyk'] as const)
      .map((k) => `<tr><th>${k.toUpperCase()}</th><td><code>${f[k]}</code></td><td><button class="copy" type="button" data-copy="${f[k]}">${T['common.copy']}</button></td></tr>`)
      .join('');
    const h6 = hex.slice(1);
    $<HTMLAnchorElement>('#pk-page').href = route('color/#' + h6);
    $<HTMLAnchorElement>('#pk-contrast').href = route(`contrast-checker/#${h6}-ffffff`);
    const nm = $('#pk-name');
    if (names.length) {
      const [n] = C.nearestNames(c, names, 1);
      nm.textContent = (n[0] === h6 ? '' : '≈ ') + n[1];
      if (n[0] === h6 && (FULL_LANGS.includes(LANG) || (n as any)[2])) $<HTMLAnchorElement>('#pk-page').href = route(`color/${h6}/`);
    }
  }
  loadNames().then((n) => { names = n; showPicked(picked); });

  function showHover(c: C.RGB) {
    const row = $('#pk-hover');
    row.style.setProperty('--hc', C.toHex(c));
    row.querySelector('b')!.textContent = C.toHex(c).toUpperCase();
  }

  function drawLoupe(x: number, y: number, clientX: number, clientY: number, touch = false) {
    if (!data) return;
    const n = 11, cell = 12;
    lg.imageSmoothingEnabled = false;
    lg.clearRect(0, 0, 132, 132);
    lg.fillStyle = '#fff'; lg.fillRect(0, 0, 132, 132);
    lg.drawImage(canvas, x - 5, y - 5, n, n, 0, 0, n * cell, n * cell);
    lg.strokeStyle = C.luminance(at(x, y)) > 0.4 ? '#000' : '#fff';
    lg.lineWidth = 2;
    lg.strokeRect(5 * cell, 5 * cell, cell, cell);
    const sr = stage.getBoundingClientRect();
    loupe.style.display = 'block';
    // The loupe is centred on the cursor; its centre square is the pixel that gets picked.
    let lx = clientX - sr.left - 66, ly = clientY - sr.top - 66;
    if (touch) {
      // A finger hides what is under it: lift the loupe above the touch point
      // and keep it fully inside the image area.
      ly -= 90;
      if (ly < 4) ly = clientY - sr.top + 40 > sr.height - 136 ? 4 : clientY - sr.top + 40;
      lx = C.clamp(lx, 4, sr.width - 136);
      ly = C.clamp(ly, 4, sr.height - 136);
    }
    loupe.style.left = lx + 'px';
    loupe.style.top = ly + 'px';
  }

  function toPixel(e: PointerEvent | MouseEvent) {
    const r = canvas.getBoundingClientRect();
    return {
      x: C.clamp(Math.floor(((e.clientX - r.left) / r.width) * canvas.width), 0, canvas.width - 1),
      y: C.clamp(Math.floor(((e.clientY - r.top) / r.height) * canvas.height), 0, canvas.height - 1),
    };
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!data) return;
    cur = toPixel(e);
    showHover(at(cur.x, cur.y));
    drawLoupe(cur.x, cur.y, e.clientX, e.clientY, e.pointerType !== 'mouse');
    if (e.pointerType !== 'mouse' && e.buttons) showPicked(at(cur.x, cur.y));
  });
  canvas.addEventListener('pointerleave', () => (loupe.style.display = 'none'));
  canvas.addEventListener('pointerdown', (e) => { if (!data) return; cur = toPixel(e); showPicked(at(cur.x, cur.y)); });
  canvas.addEventListener('keydown', (e) => {
    if (!data) return;
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      cur = { x: C.clamp(cur.x + moves[e.key][0], 0, data.width - 1), y: C.clamp(cur.y + moves[e.key][1], 0, data.height - 1) };
      const r = canvas.getBoundingClientRect();
      showHover(at(cur.x, cur.y));
      drawLoupe(cur.x, cur.y, r.left + ((cur.x + 0.5) / data.width) * r.width, r.top + ((cur.y + 0.5) / data.height) * r.height);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      showPicked(at(cur.x, cur.y));
    }
  });
  canvas.addEventListener('focus', () => { if (data && !cur.x && !cur.y) cur = { x: data.width >> 1, y: data.height >> 1 }; });

  function renderPalette() {
    if (!data) return;
    const k = +$<HTMLSelectElement>('#pk-k').value;
    const res = C.extractPalette(data.data, k);
    palette = res.map((p) => C.toHex(p.color));
    $('#pk-palette').innerHTML = res
      .map((p, i) => {
        const hex = C.toHex(p.color);
        return `<button class="chip" type="button" data-copy="${hex}" style="--c:${hex};--i:${i}"><span class="chip-c"></span><span class="chip-l">${hex.toUpperCase()}</span><span class="chip-s">${Math.round(p.share * 100)}%</span></button>`;
      })
      .join('');
    $<HTMLAnchorElement>('#pk-gen').href = route('palette-generator/#' + palette.map((h) => h.slice(1)).join('-'));
  }
  $('#pk-k').addEventListener('change', renderPalette);

  initImageInput($('#pk-drop'), (img) => {
    data = drawToCanvas(img, canvas);
    cur = { x: data.width >> 1, y: data.height >> 1 };
    // Start from the most common color, so the inspector is never empty.
    renderPalette();
    if (palette[0]) showPicked(C.parseHex(palette[0])!);
  });

  $('[data-fs]')?.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen?.();
  });

  // Export menu
  const menu = $('#pk-export');
  menu.querySelector('button')!.addEventListener('click', () => menu.classList.toggle('open'));
  document.addEventListener('click', (e) => { if (!menu.contains(e.target as Node)) menu.classList.remove('open'); });
  menu.querySelectorAll<HTMLButtonElement>('[data-ex]').forEach((b) =>
    b.addEventListener('click', async () => {
      menu.classList.remove('open');
      const ex = b.dataset.ex;
      if (ex === 'png') download('palette.png', await palettePng(palette));
      if (ex === 'svg') download('palette.svg', paletteSvg(palette), 'image/svg+xml');
      if (ex === 'css') download('palette.css', paletteCss(palette), 'text/css');
      if (ex === 'json') download('palette.json', paletteJson(palette), 'application/json');
    }),
  );

  // Saved picks in localStorage
  const KEY = 'cp.picks';
  const getPicks = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const renderPicks = () => {
    const p = getPicks();
    $('#pk-picks-empty').hidden = p.length > 0;
    $('#pk-picks').innerHTML = p.map((h) => `<button class="chip" type="button" data-copy="${h}" style="--c:${h}"><span class="chip-c"></span><span class="chip-l">${h.toUpperCase()}</span></button>`).join('');
  };
  $('#pk-save').addEventListener('click', () => {
    const hex = C.toHex(picked);
    const p = [hex, ...getPicks().filter((h) => h !== hex)].slice(0, 24);
    localStorage.setItem(KEY, JSON.stringify(p));
    renderPicks();
    $('#pk-picks .chip')?.classList.add('new');
    copy(hex);
  });
  $('#pk-clear').addEventListener('click', () => { localStorage.removeItem(KEY); renderPicks(); });
  renderPicks();
}
