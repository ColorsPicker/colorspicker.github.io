import * as C from '../lib/color';
import { $, $$, strings, route } from './ui';
import { initImageInput, drawToCanvas } from './imageinput';

export function initBlindness() {
  const T = strings();
  const tabs = $$<HTMLButtonElement>('[role=tab]');
  const pill = $('.tabs .pill');
  const movePill = () => {
    const on = tabs.find((t) => t.getAttribute('aria-selected') === 'true')!;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  movePill();
  document.fonts?.ready.then(movePill);
  const select = (tab: HTMLButtonElement, instant = false) => {
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = t !== tab;
    });
    // Keyboard changes move the pill at once, as the tab-indicator study asks.
    const list = $('.tabs');
    list.classList.toggle('instant', instant);
    movePill();
    if (instant) requestAnimationFrame(() => list.classList.remove('instant'));
  };
  $('.tabs').addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    tabs[next].focus({ preventScroll: true });
    tabs[next].click();
    select(tabs[next], true);
  });
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      select(tab);
      history.replaceState(null, '', tab.id === 'tab-one' ? '#' + C.toHex(cur).slice(1) : location.pathname);
    }),
  );

  const canvases = $$<HTMLCanvasElement>('.sim canvas');
  initImageInput($('#bl-drop'), (img) => {
    const orig = canvases[0];
    const src = drawToCanvas(img, orig, 900);
    // Render one simulation per frame so the page stays responsive on large images.
    canvases.slice(1).forEach((cv, i) => {
      setTimeout(() => {
        cv.width = src.width; cv.height = src.height;
        const g = cv.getContext('2d')!;
        const out = g.createImageData(src.width, src.height);
        C.simulateImageData(src.data, out.data, cv.dataset.type as C.CVD);
        g.putImageData(out, 0, 0);
      }, i * 16);
    });
  });

  let cur = C.parseHex('#2596be')!;
  const cp = $<HTMLInputElement>('#bl-cp'), ct = $<HTMLInputElement>('#bl-ct');
  const renderOne = () => {
    $('#bl-list').innerHTML = [`<figure class="cvd"><a class="cvd-c" style="display:block;background:${C.toHex(cur)}" href="${route('color/#' + C.toHex(cur).slice(1))}"></a><figcaption><b>${T['blind.original']}</b><span>${C.toHex(cur)}</span></figcaption></figure>`]
      .concat(C.CVDS.map((k) => {
        const s = C.simulate(cur, k);
        return `<figure class="cvd"><span class="cvd-c" style="background:${C.toHex(s)}"></span><figcaption><b>${T['cvd.' + k]}</b><span>${C.toHex(s)} · ${C.similarity(cur, s)}% ${T['blind.similarity']}</span></figcaption></figure>`;
      }))
      .join('');
    cp.value = C.toHex(cur);
  };
  cp.addEventListener('input', () => { cur = C.parseHex(cp.value)!; ct.value = cp.value; renderOne(); });
  ct.addEventListener('input', () => { const c = C.parseAny(ct.value); if (c) { cur = c; renderOne(); } });
  const h = C.parseHex(location.hash.slice(1));
  if (h) { cur = h; ct.value = C.toHex(h); $('#tab-one').click(); }
  renderOne();
}
