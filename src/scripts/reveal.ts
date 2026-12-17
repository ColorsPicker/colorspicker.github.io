// Starts the illustrations' animations when they scroll into view, and pauses them off screen.
export function initReveal() {
  const els = document.querySelectorAll<HTMLElement>('.vg, [data-reveal]');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target.hasAttribute('data-reveal')) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }
      else e.target.classList.toggle('in', e.isIntersecting);
    }
  }, { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}
