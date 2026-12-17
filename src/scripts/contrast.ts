import * as C from '../lib/color';
import { num as fmtNum } from '../lib/i18n-core';
import { $, $$, strings, LANG, reduced } from './ui';

export function initContrast() {
  const T = strings();
  const fgT = $<HTMLInputElement>('#cc-fg'), bgT = $<HTMLInputElement>('#cc-bg');
  const fgP = $<HTMLInputElement>('#cc-fgp'), bgP = $<HTMLInputElement>('#cc-bgp');
  let fg = C.parseHex(fgT.value)!, bg = C.parseHex(bgT.value)!;
  const num = (n: number, d = 2) => fmtNum(LANG, n, d);

  let shownRatio = 0, raf = 0;
  const tweenRatio = (to: number) => {
    cancelAnimationFrame(raf);
    const from = shownRatio, t0 = performance.now(), dur = reduced() ? 0 : 260;
    const step = (now: number) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      shownRatio = from + (to - from) * (1 - (1 - k) ** 3);
      $('#cc-ratio').textContent = `${num(k === 1 ? to : shownRatio)}:1`;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  function update(syncInputs = true) {
    const fh = C.toHex(fg), bh = C.toHex(bg);
    if (syncInputs) { fgT.value = fh; bgT.value = bh; }
    fgP.value = fh; bgP.value = bh;
    const pv = $('#cc-preview');
    pv.style.color = fh; pv.style.background = bh;
    const r = C.contrastRatio(fg, bg);
    tweenRatio(Math.floor(r * 100) / 100);
    $$('[data-g]').forEach((td) => {
      const ok = r >= +td.dataset.g!;
      const changed = td.dataset.ok !== undefined && td.dataset.ok !== String(ok);
      td.dataset.ok = String(ok);
      td.innerHTML = `<span class="badge ${ok ? 'ok' : 'no'}">${ok ? T['contrast.pass'] : T['contrast.fail']}</span> <span class="muted">${num(+td.dataset.g!, 1).replace(/[.,]0$/, '')}:1</span>`;
      if (changed) td.querySelector('.badge')!.classList.add('flip');
    });
    const lc = C.apca(fg, bg);
    $('#cc-lc').textContent = 'Lc ' + num(lc, 1);
    const a = Math.abs(lc);
    const lvl = [90, 75, 60, 45, 30, 15].find((v) => a >= v) ?? 0;
    $('#cc-lc-note').textContent = T['contrast.apca.' + lvl];
    $('#cc-err').textContent = '';
    history.replaceState(null, '', '#' + fh.slice(1) + '-' + bh.slice(1));
  }
  const onText = (el: HTMLInputElement, set: (c: C.RGB) => void) =>
    el.addEventListener('input', () => { const c = C.parseAny(el.value); if (c) { set(c); update(false); } });
  onText(fgT, (c) => (fg = c));
  onText(bgT, (c) => (bg = c));
  fgP.addEventListener('input', () => { fg = C.parseHex(fgP.value)!; update(); });
  bgP.addEventListener('input', () => { bg = C.parseHex(bgP.value)!; update(); });
  $('#cc-swap').addEventListener('click', () => { [fg, bg] = [bg, fg]; update(); });
  $$('[data-fix]').forEach((b) =>
    b.addEventListener('click', () => {
      const fixed = C.fixContrast(fg, bg, +b.dataset.fix!);
      if (!fixed) { $('#cc-err').textContent = T['contrast.fixNone']; return; }
      fg = fixed; update();
    }),
  );
  const [a, b] = location.hash.slice(1).split('-');
  const pa = a && C.parseHex(a), pb = b && C.parseHex(b);
  if (pa) fg = pa;
  if (pb) bg = pb;
  update();
}
