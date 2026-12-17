import * as C from '../lib/color';
import { $, $$, route, strings } from './ui';

export function initConverter() {
  const T = strings();
  const root = $('#cv');
  const from = root.dataset.from as 'hex' | 'rgb' | 'hsl' | 'cmyk';
  const to = root.dataset.to as C.FormatKey | '';
  const input = $<HTMLInputElement>('#cv-in');
  const picker = $<HTMLInputElement>('#cv-pick');
  const update = (c: C.RGB, fromPicker = false) => {
    const f = C.formats(c);
    $('#cv-sw').style.setProperty('--c', f.hex);
    picker.value = f.hex;
    if (fromPicker) input.value = f[from];
    $$('[data-k]').forEach((el) => (el.textContent = f[el.dataset.k as C.FormatKey]));
    $$('[data-kb]').forEach((el) => (el.dataset.copy = f[el.dataset.kb as C.FormatKey]));
    if (to) { $('#cv-main').textContent = f[to]; $('#cv-main-copy').dataset.copy = f[to]; }
    $<HTMLAnchorElement>('#cv-page').href = route('color/#' + f.hex.slice(1));
  };
  input.addEventListener('input', () => {
    const c = C.parseAny(input.value, from);
    $('#cv-err').textContent = c ? '' : T['convert.invalid'];
    if (c) update(c);
  });
  picker.addEventListener('input', () => update(C.parseHex(picker.value)!, true));
  const fromHash = C.parseAny(decodeURIComponent(location.hash.slice(1)));
  if (fromHash) update(fromHash, true);
}
