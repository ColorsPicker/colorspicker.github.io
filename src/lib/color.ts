// Color math shared by build-time pages and browser scripts. No dependencies.

export type RGB = { r: number; g: number; b: number };

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const round = (x: number, d = 0) => {
  const p = 10 ** d;
  const v = Math.round(x * p) / p;
  return Object.is(v, -0) ? 0 : v;
};

// ---------- HEX ----------
export function parseHex(input: string): RGB | null {
  let s = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  if (/^[0-9a-f]{8}$/.test(s)) s = s.slice(0, 6);
  if (!/^[0-9a-f]{6}$/.test(s)) return null;
  return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
}
export function toHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
export const normHex = (hex: string) => {
  const c = parseHex(hex);
  return c ? toHex(c) : null;
};

// ---------- HSL / HSV / HWB ----------
export function rgbToHsl({ r, g, b }: RGB) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  const d = max - min;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}
export function hslToRgb(h: number, s: number, l: number): RGB {
  h = ((h % 360) + 360) % 360; s = clamp(s / 100); l = clamp(l / 100);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}
export function rgbToHsv({ r, g, b }: RGB) {
  const { h } = rgbToHsl({ r, g, b });
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return { h, s: max ? ((max - min) / max) * 100 : 0, v: max * 100 };
}
export function hsvToRgb(h: number, s: number, v: number): RGB {
  s /= 100; v /= 100;
  const l = v * (1 - s / 2);
  const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return hslToRgb(h, sl * 100, l * 100);
}
export function rgbToHwb(c: RGB) {
  const { h } = rgbToHsl(c);
  return { h, w: (Math.min(c.r, c.g, c.b) / 255) * 100, b: (1 - Math.max(c.r, c.g, c.b) / 255) * 100 };
}

// ---------- CMYK (naive, device independent) ----------
export function rgbToCmyk({ r, g, b }: RGB) {
  r /= 255; g /= 255; b /= 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: ((1 - r - k) / (1 - k)) * 100, m: ((1 - g - k) / (1 - k)) * 100, y: ((1 - b - k) / (1 - k)) * 100, k: k * 100 };
}
export function cmykToRgb(c: number, m: number, y: number, k: number): RGB {
  c /= 100; m /= 100; y /= 100; k /= 100;
  return { r: 255 * (1 - c) * (1 - k), g: 255 * (1 - m) * (1 - k), b: 255 * (1 - y) * (1 - k) };
}

// ---------- Linear sRGB, XYZ, Lab, Luv, OKLab ----------
export const lin = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
export const delin = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055);

export function rgbToXyz(c: RGB) {
  const r = lin(c.r), g = lin(c.g), b = lin(c.b);
  return {
    x: (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) * 100,
    y: (0.2126729 * r + 0.7151522 * g + 0.072175 * b) * 100,
    z: (0.0193339 * r + 0.119192 * g + 0.9503041 * b) * 100,
  };
}
const WN = { x: 95.047, y: 100, z: 108.883 };
export function rgbToLab(c: RGB) {
  const { x, y, z } = rgbToXyz(c);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(x / WN.x), fy = f(y / WN.y), fz = f(z / WN.z);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}
const polar = (a: number, b: number) => {
  const c = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { c, h: c < 1e-4 ? 0 : h };
};
export function rgbToLch(c: RGB) {
  const { l, a, b } = rgbToLab(c);
  return { l, ...polar(a, b) };
}
export function rgbToLuv(c: RGB) {
  const { x, y, z } = rgbToXyz(c);
  const yr = y / WN.y;
  const l = yr > 216 / 24389 ? 116 * Math.cbrt(yr) - 16 : (24389 / 27) * yr;
  const den = x + 15 * y + 3 * z;
  const dn = WN.x + 15 * WN.y + 3 * WN.z;
  if (!den) return { l: 0, u: 0, v: 0 };
  const up = (4 * x) / den, vp = (9 * y) / den;
  const un = (4 * WN.x) / dn, vn = (9 * WN.y) / dn;
  return { l, u: 13 * l * (up - un), v: 13 * l * (vp - vn) };
}
export function rgbToOklab(c: RGB) {
  const r = lin(c.r), g = lin(c.g), b = lin(c.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}
export function rgbToOklch(c: RGB) {
  const { l, a, b } = rgbToOklab(c);
  return { l, ...polar(a, b) };
}
export function oklabDist(a: RGB, b: RGB) {
  const x = rgbToOklab(a), y = rgbToOklab(b);
  return Math.hypot(x.l - y.l, x.a - y.a, x.b - y.b);
}

// ---------- Formatting ----------
export type FormatKey = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'hwb' | 'cmyk' | 'xyz' | 'lab' | 'lch' | 'luv' | 'oklab' | 'oklch';
export function formats(c: RGB): Record<FormatKey, string> {
  const hsl = rgbToHsl(c), hsv = rgbToHsv(c), hwb = rgbToHwb(c), k = rgbToCmyk(c), xyz = rgbToXyz(c);
  const lab = rgbToLab(c), lch = rgbToLch(c), luv = rgbToLuv(c), ok = rgbToOklab(c), okc = rgbToOklch(c);
  const R = (v: number) => Math.round(v);
  return {
    hex: toHex(c),
    rgb: `rgb(${R(c.r)}, ${R(c.g)}, ${R(c.b)})`,
    hsl: `hsl(${R(hsl.h)}, ${R(hsl.s)}%, ${R(hsl.l)}%)`,
    hsv: `hsv(${R(hsv.h)}, ${R(hsv.s)}%, ${R(hsv.v)}%)`,
    hwb: `hwb(${R(hwb.h)} ${R(hwb.w)}% ${R(hwb.b)}%)`,
    cmyk: `cmyk(${R(k.c)}%, ${R(k.m)}%, ${R(k.y)}%, ${R(k.k)}%)`,
    xyz: `xyz(${round(xyz.x, 2)}, ${round(xyz.y, 2)}, ${round(xyz.z, 2)})`,
    lab: `lab(${round(lab.l, 2)} ${round(lab.a, 2)} ${round(lab.b, 2)})`,
    lch: `lch(${round(lch.l, 2)} ${round(lch.c, 2)} ${round(lch.h, 1)})`,
    luv: `luv(${round(luv.l, 2)}, ${round(luv.u, 2)}, ${round(luv.v, 2)})`,
    oklab: `oklab(${round(ok.l, 3)} ${round(ok.a, 3)} ${round(ok.b, 3)})`,
    oklch: `oklch(${round(okc.l, 3)} ${round(okc.c, 3)} ${round(okc.h, 1)})`,
  };
}

// Parses hex, rgb(), hsl(), hsv(), cmyk() or bare numbers (interpreted with `hint`).
export function parseAny(input: string, hint: 'hex' | 'rgb' | 'hsl' | 'cmyk' | 'hsv' = 'hex'): RGB | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  const hex = parseHex(s);
  if (hex && (hint === 'hex' || s.startsWith('#') || /[a-f]/.test(s))) return hex;
  const fn = s.match(/^([a-z]+)\s*\(/)?.[1];
  const nums = (s.match(/-?\d*\.?\d+/g) || []).map(Number);
  const kind = fn ? fn.replace(/a$/, '') : hint;
  if (kind === 'rgb' && nums.length >= 3 && nums.slice(0, 3).every((n) => n >= 0 && n <= 255))
    return { r: nums[0], g: nums[1], b: nums[2] };
  if (kind === 'hsl' && nums.length >= 3) return hslToRgb(nums[0], clamp(nums[1], 0, 100), clamp(nums[2], 0, 100));
  if (kind === 'hsv' && nums.length >= 3) return hsvToRgb(nums[0], clamp(nums[1], 0, 100), clamp(nums[2], 0, 100));
  if (kind === 'cmyk' && nums.length >= 4) return cmykToRgb(...(nums.slice(0, 4).map((n) => clamp(n, 0, 100)) as [number, number, number, number]));
  if (hex) return hex;
  return null;
}

// ---------- Contrast: WCAG 2.x and APCA ----------
export function luminance(c: RGB) {
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}
export function contrastRatio(a: RGB, b: RGB) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
// APCA-W3 0.0.98G-4g. Returns Lc (positive: dark text on light bg, negative: light on dark).
export function apca(text: RGB, bg: RGB) {
  const Y = (c: RGB) => {
    const y = 0.2126729 * (c.r / 255) ** 2.4 + 0.7151522 * (c.g / 255) ** 2.4 + 0.072175 * (c.b / 255) ** 2.4;
    return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
  };
  const yt = Y(text), yb = Y(bg);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  let out: number;
  if (yb > yt) {
    const sapc = (yb ** 0.56 - yt ** 0.57) * 1.14;
    out = sapc < 0.1 ? 0 : sapc - 0.027;
  } else {
    const sapc = (yb ** 0.65 - yt ** 0.62) * 1.14;
    out = sapc > -0.1 ? 0 : sapc + 0.027;
  }
  return out * 100;
}
// Nudges the lightness of `fg` until it meets `target` ratio against `bg`. Keeps hue and saturation.
export function fixContrast(fg: RGB, bg: RGB, target: number): RGB | null {
  if (contrastRatio(fg, bg) >= target) return fg;
  const { h, s, l } = rgbToHsl(fg);
  let best: RGB | null = null, bestD = Infinity;
  for (let L = 0; L <= 100; L += 0.25) {
    const c = hslToRgb(h, s, L);
    const rounded = parseHex(toHex(c))!;
    if (contrastRatio(rounded, bg) >= target && Math.abs(L - l) < bestD) {
      best = rounded; bestD = Math.abs(L - l);
    }
  }
  return best;
}

// ---------- Harmonies, tints, shades ----------
export type Harmony = 'complementary' | 'split' | 'analogous' | 'triadic' | 'tetradic' | 'monochromatic';
export const HARMONIES: Harmony[] = ['complementary', 'split', 'analogous', 'triadic', 'tetradic', 'monochromatic'];
export function harmony(c: RGB, kind: Harmony): RGB[] {
  const { h, s, l } = rgbToHsl(c);
  const rot = (d: number) => hslToRgb(h + d, s, l);
  switch (kind) {
    case 'complementary': return [c, rot(180)];
    case 'split': return [c, rot(150), rot(210)];
    case 'analogous': return [rot(-30), c, rot(30)];
    case 'triadic': return [c, rot(120), rot(240)];
    case 'tetradic': return [c, rot(90), rot(180), rot(270)];
    case 'monochromatic': return [hslToRgb(h, s, clamp(l - 30, 5, 95)), hslToRgb(h, s, clamp(l - 15, 5, 95)), c, hslToRgb(h, s, clamp(l + 15, 5, 95)), hslToRgb(h, s, clamp(l + 30, 5, 95))];
  }
}
export const mix = (a: RGB, b: RGB, t: number): RGB => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
export const tints = (c: RGB) => Array.from({ length: 9 }, (_, i) => mix(c, { r: 255, g: 255, b: 255 }, (i + 1) / 10));
export const shades = (c: RGB) => Array.from({ length: 9 }, (_, i) => mix(c, { r: 0, g: 0, b: 0 }, (i + 1) / 10));

// ---------- Color vision deficiency (Machado et al. 2009) ----------
export type CVD = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia' | 'protanomaly' | 'deuteranomaly' | 'tritanomaly' | 'achromatomaly';
export const CVDS: CVD[] = ['protanopia', 'protanomaly', 'deuteranopia', 'deuteranomaly', 'tritanopia', 'tritanomaly', 'achromatopsia', 'achromatomaly'];
const M: Record<string, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  protanomaly: [0.38545, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.02219, 1.029632],
  deuteranomaly: [0.547494, 0.607765, -0.155259, 0.181692, 0.781742, 0.036566, -0.01041, 0.027275, 0.983136],
  tritanomaly: [1.193214, -0.109812, -0.083402, -0.058496, 0.97941, 0.079086, 0.002346, 0.403492, 0.594162],
};
// Lookup tables make whole-image simulation fast.
const LIN = Array.from({ length: 256 }, (_, i) => lin(i));
const DELIN = Array.from({ length: 4096 }, (_, i) => Math.round(clamp(delin(i / 4095), 0, 255)));
const out8 = (v: number) => DELIN[Math.round(clamp(v) * 4095)];

export function simulateLinear(r: number, g: number, b: number, type: CVD): [number, number, number] {
  if (type === 'achromatopsia' || type === 'achromatomaly') {
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const t = type === 'achromatopsia' ? 1 : 0.6;
    return [r + (y - r) * t, g + (y - g) * t, b + (y - b) * t];
  }
  const m = M[type];
  return [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];
}
export function simulate(c: RGB, type: CVD): RGB {
  const [r, g, b] = simulateLinear(LIN[Math.round(c.r)], LIN[Math.round(c.g)], LIN[Math.round(c.b)], type);
  return { r: out8(r), g: out8(g), b: out8(b) };
}
export function simulateImageData(src: Uint8ClampedArray, dst: Uint8ClampedArray, type: CVD) {
  for (let i = 0; i < src.length; i += 4) {
    const [r, g, b] = simulateLinear(LIN[src[i]], LIN[src[i + 1]], LIN[src[i + 2]], type);
    dst[i] = out8(r); dst[i + 1] = out8(g); dst[i + 2] = out8(b); dst[i + 3] = src[i + 3];
  }
}
export const similarity = (a: RGB, b: RGB) => Math.round(clamp(1 - oklabDist(a, b) / 0.4) * 100);

// ---------- Palette extraction (k-means++ in OKLab) ----------
export function extractPalette(data: Uint8ClampedArray, k: number, maxSamples = 12000): { color: RGB; share: number }[] {
  const n = data.length / 4;
  const step = Math.max(1, Math.floor(n / maxSamples));
  const pts: number[][] = [];
  for (let i = 0; i < n; i += step) {
    const o = i * 4;
    if (data[o + 3] < 128) continue;
    const lab = rgbToOklab({ r: data[o], g: data[o + 1], b: data[o + 2] });
    pts.push([lab.l, lab.a, lab.b, data[o], data[o + 1], data[o + 2]]);
  }
  if (!pts.length) return [];
  k = Math.min(k, pts.length);
  // Deterministic PRNG so the same image always gives the same palette.
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const d2 = (p: number[], c: number[]) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
  const centers: number[][] = [pts[Math.floor(rnd() * pts.length)].slice(0, 3)];
  const dist = pts.map((p) => d2(p, centers[0]));
  while (centers.length < k) {
    const sum = dist.reduce((a, b) => a + b, 0);
    if (!sum) break;
    let t = rnd() * sum, idx = 0;
    while ((t -= dist[idx]) > 0 && idx < pts.length - 1) idx++;
    centers.push(pts[idx].slice(0, 3));
    pts.forEach((p, i) => (dist[i] = Math.min(dist[i], d2(p, centers[centers.length - 1]))));
  }
  const assign = new Int32Array(pts.length);
  for (let iter = 0; iter < 14; iter++) {
    pts.forEach((p, i) => {
      let best = 0, bd = Infinity;
      centers.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; best = j; } });
      assign[i] = best;
    });
    const acc = centers.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => { const a = acc[assign[i]]; a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++; });
    acc.forEach((a, j) => { if (a[3]) centers[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  // Report the actual pixel nearest each center, so every swatch is a color that exists in the image.
  const res = centers.map((c, j) => {
    let best: number[] | null = null, bd = Infinity, count = 0;
    pts.forEach((p, i) => { if (assign[i] !== j) return; count++; const d = d2(p, c); if (d < bd) { bd = d; best = p; } });
    return best ? { color: { r: best[3], g: best[4], b: best[5] }, share: count / pts.length } : null;
  }).filter(Boolean) as { color: RGB; share: number }[];
  return res.sort((a, b) => b.share - a.share);
}

// ---------- Naming helpers ----------
export type Named = [string, string]; // [hex without #, name]
const labCache = new WeakMap<Named[], { l: number; a: number; b: number }[]>();
export function nearestNames(c: RGB, list: Named[], count = 1): Named[] {
  let labs = labCache.get(list);
  if (!labs) { labs = list.map((n) => rgbToOklab(parseHex(n[0])!)); labCache.set(list, labs); }
  const t = rgbToOklab(c);
  const top: { i: number; d: number }[] = [];
  for (let i = 0; i < list.length; i++) {
    const o = labs[i];
    const d = (o.l - t.l) ** 2 + (o.a - t.a) ** 2 + (o.b - t.b) ** 2;
    if (top.length < count || d < top[top.length - 1].d) {
      top.push({ i, d });
      top.sort((a, b) => a.d - b.d);
      if (top.length > count) top.pop();
    }
  }
  return top.map((x) => list[x.i]);
}

export type Family = 'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'purple' | 'pink' | 'brown' | 'white' | 'gray' | 'black';
export function family(c: RGB): Family {
  const { h, s, l } = rgbToHsl(c);
  if (l > 94) return 'white';
  if (l < 9) return 'black';
  if (s < 12) return l > 85 ? 'white' : l < 18 ? 'black' : 'gray';
  if (h >= 15 && h < 45 && l < 45) return 'brown';
  if (h < 12 || h >= 345) return l > 75 ? 'pink' : 'red';
  if (h < 40) return 'orange';
  if (h < 66) return 'yellow';
  if (h < 160) return 'green';
  if (h < 195) return 'cyan';
  if (h < 255) return 'blue';
  if (h < 290) return 'purple';
  return 'pink';
}
export const readableOn = (c: RGB): RGB => (contrastRatio(c, { r: 255, g: 255, b: 255 }) >= contrastRatio(c, { r: 0, g: 0, b: 0 }) ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 });
