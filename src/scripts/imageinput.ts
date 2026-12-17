import { BASE } from './ui';

// Wires upload, drag and drop, paste and URL loading for a .drop container.
export function initImageInput(root: HTMLElement, onImage: (img: HTMLImageElement) => void) {
  const err = root.querySelector<HTMLElement>('[data-err]')!;
  const show = (msg = '') => (err.textContent = msg);
  const load = (src: string, cors = false) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      if (cors) img.crossOrigin = 'anonymous';
      img.onload = () => { show(); onImage(img); resolve(); };
      img.onerror = () => { show(cors ? err.dataset.urlError : err.dataset.fileError); resolve(); };
      img.src = src;
    });
  const fromFile = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return show(err.dataset.fileError);
    load(URL.createObjectURL(f));
  };
  root.querySelectorAll<HTMLInputElement>('[data-file]').forEach((i) => i.addEventListener('change', (e) => { mark(); fromFile((e.target as HTMLInputElement).files?.[0]); }));
  root.querySelector<HTMLFormElement>('[data-url]')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (e.target as HTMLFormElement).querySelector('input')!.value.trim();
    if (v) load(v, true);
  });
  root.addEventListener('dragover', (e) => { e.preventDefault(); root.classList.add('over'); });
  root.addEventListener('dragleave', () => root.classList.remove('over'));
  root.addEventListener('drop', (e) => { e.preventDefault(); root.classList.remove('over'); fromFile(e.dataTransfer?.files?.[0]); });
  window.addEventListener('paste', (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); fromFile(item.getAsFile()); }
  });
  const samples = [...root.querySelectorAll<HTMLButtonElement>('[data-sample]')];
  const mark = (b?: HTMLButtonElement) => samples.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
  samples.forEach((b) => b.addEventListener('click', () => { mark(b); load(b.dataset.sample!); }));
  root.addEventListener('drop', () => mark());
  // The Android app hands over shared photos through window.cpOpenImage (or sessionStorage before navigating here).
  (window as any).cpOpenImage = (src: string) => { mark(); load(src); };
  const shared = sessionStorage.getItem('cp.shared');
  if (shared) { sessionStorage.removeItem('cp.shared'); mark(); load(shared); }
  else load(samples[0]?.dataset.sample ?? BASE + 'sample.svg');
}

// Draws an image into a canvas, limited to maxSide pixels, and returns its pixels.
export function drawToCanvas(img: HTMLImageElement, canvas: HTMLCanvasElement, maxSide = 2400) {
  const w = img.naturalWidth || 1200, h = img.naturalHeight || 800;
  const s = Math.min(1, maxSide / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * s));
  canvas.height = Math.max(1, Math.round(h * s));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return g.getImageData(0, 0, canvas.width, canvas.height);
}
