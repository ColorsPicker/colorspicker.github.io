// FAQ panel, copied from the microinteractions.dev study: https://microinteractions.dev/faq-panel/
const MOVE = 300;
const EASE = "cubic-bezier(0.64, 0, 0.2, 1)";
const RETARGET = "cubic-bezier(0.23, 1, 0.32, 1)";
const SHOW = 240;
const TEXT_OUT = 140;
const TEXT_IN = 210;
const TEXT_OUT_EASE = "cubic-bezier(0.215, 0.61, 0.355, 1)";
const TEXT_IN_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SHIFT = 6;
const BLUR = 3;
const FADE = 150;
let faqId = 0;
class FaqPanel extends HTMLElement {
  #controller;
  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const panel = this.querySelector("[data-panel]");
    const items = [...this.querySelectorAll("[data-item]")];
    const triggers = items.map((item) => item.querySelector("[data-trigger]"));
    const answers = items.map((item) => item.querySelector("[data-answer]"));
    if (!panel || !items.length || triggers.includes(null) || answers.includes(null)) {
      throw new Error("FaqPanel: needs a panel, and a trigger and an answer in every item.");
    }
    const buttons = triggers;
    const regions = answers;
    const texts = regions.map((answer) => answer.firstElementChild ?? answer);
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let open = buttons.findIndex((button) => button.getAttribute("aria-expanded") === "true");
    let run = 0;
    let moving = [];
    let stale = false;
    this.style.setProperty("--fqp-move", `${MOVE}ms`);
    this.style.setProperty("--fqp-ease", EASE);
    const id = ++faqId;
    buttons.forEach((button, i) => {
      button.id ||= `faq-panel-${id}-question-${i}`;
      regions[i].id ||= `faq-panel-${id}-answer-${i}`;
      button.setAttribute("aria-controls", regions[i].id);
      regions[i].setAttribute("aria-labelledby", button.id);
    });
    const box = (element) => {
      const host = this.getBoundingClientRect();
      const scale = host.width / this.offsetWidth || 1;
      const rect = element.getBoundingClientRect();
      return { y: (rect.top - host.top) / scale - this.clientTop, height: rect.height / scale };
    };
    let closed = 0;
    let reserve = 0;
    const measure = () => {
      const saved = regions.map((answer) => [answer.getAttribute("hidden"), answer.style.height]);
      const minHeight = this.style.minHeight;
      this.style.minHeight = "";
      regions.forEach((answer) => answer.setAttribute("hidden", "until-found"));
      closed = box(this).height;
      regions.forEach((answer) => {
        answer.removeAttribute("hidden");
        answer.style.height = "";
      });
      reserve = closed + Math.max(...regions.map((answer) => box(answer).height));
      regions.forEach((answer, i) => {
        const [hidden, height] = saved[i];
        if (hidden === null) answer.removeAttribute("hidden");
        else answer.setAttribute("hidden", hidden);
        answer.style.height = height;
      });
      this.style.minHeight = minHeight;
    };
    const sync = () => {
      buttons.forEach((button, i) => button.setAttribute("aria-expanded", String(i === open)));
      regions.forEach((answer, i) => {
        answer.style.height = "";
        answer.inert = false;
        if (i === open) answer.removeAttribute("hidden");
        else answer.setAttribute("hidden", "until-found");
      });
      this.style.minHeight = open < 0 ? "" : `${reserve}px`;
    };
    const place = () => {
      if (open < 0) {
        panel.style.opacity = "0";
        return;
      }
      const { y, height } = box(items[open]);
      panel.style.transform = `translateY(${y}px)`;
      panel.style.height = `${height}px`;
      panel.style.opacity = "";
    };
    const settle = () => {
      moving.forEach((animation) => animation.cancel());
      moving = [];
      if (stale) {
        stale = false;
        measure();
      }
      sync();
      place();
    };
    const select = (index, animate) => {
      const next = index === open ? -1 : index;
      const interrupted = panel.getAnimations().length > 0;
      const panelStyle = getComputedStyle(panel);
      const shown = Number(panelStyle.opacity) > 0;
      const from = shown ? box(panel) : box(items[index].firstElementChild);
      const fromOpacity = Number(panelStyle.opacity);
      const heights = regions.map((answer) => answer.hasAttribute("hidden") ? 0 : box(answer).height);
      const card = box(this).height;
      const textStates = texts.map((text) => {
        const { opacity: opacity2, transform, filter } = getComputedStyle(text);
        return { opacity: opacity2, transform, filter };
      });
      const shows = open < 0 || next < 0;
      const duration = shows ? SHOW : MOVE;
      const easing = shows || interrupted ? RETARGET : EASE;
      run++;
      const current = run;
      panel.getAnimations().forEach((animation) => animation.cancel());
      moving.forEach((animation) => animation.cancel());
      moving = [];
      open = next;
      this.style.setProperty("--fqp-move", `${duration}ms`);
      this.style.setProperty("--fqp-ease", easing);
      sync();
      if (!animate || reduceMotion.matches) {
        place();
        if (animate && next >= 0) {
          moving.push(texts[next].animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: TEXT_IN_EASE }));
        }
        return;
      }
      regions.forEach((answer, i) => {
        if (i !== next && heights[i] > 0) {
          answer.removeAttribute("hidden");
          answer.style.height = "0px";
          answer.inert = true;
        }
      });
      const to = box(items[next >= 0 ? next : index]);
      const target = regions.map((answer, i) => i === next ? box(answer).height : 0);
      const direction = to.y < from.y ? -1 : 1;
      place();
      if (next < 0) {
        panel.style.transform = `translateY(${to.y}px)`;
        panel.style.height = `${to.height}px`;
        panel.style.opacity = "0";
      }
      const opacity = next < 0 ? 0 : 1;
      const move = panel.animate(
        [
          { offset: 0, transform: `translateY(${from.y}px)`, height: `${from.height}px`, easing },
          { offset: 0, opacity: fromOpacity },
          { offset: 0.5, opacity },
          { offset: 1, transform: `translateY(${to.y}px)`, height: `${to.height}px`, opacity }
        ],
        { duration }
      );
      const cardTarget = next < 0 ? closed : reserve;
      if (Math.abs(card - cardTarget) >= 0.5) {
        moving.push(this.animate([{ minHeight: `${card}px` }, { minHeight: `${cardTarget}px` }], { duration, easing }));
      }
      regions.forEach((answer, i) => {
        if (Math.abs(heights[i] - target[i]) < 0.5) return;
        moving.push(answer.animate([{ height: `${heights[i]}px` }, { height: `${target[i]}px` }], { duration, easing }));
      });
      const away = (sign) => ({ opacity: 0, transform: `translateY(${sign * SHIFT}px)`, filter: `blur(${BLUR}px)` });
      const rest = { opacity: 1, transform: "none", filter: "none" };
      texts.forEach((text, i) => {
        if (i === next) {
          const resuming = heights[i] > 0;
          moving.push(
            text.animate([resuming ? textStates[i] : away(-direction), rest], {
              duration: TEXT_IN,
              delay: resuming ? 0 : duration - TEXT_IN,
              easing: TEXT_IN_EASE,
              fill: "backwards"
            })
          );
        } else if (heights[i] > 0) {
          moving.push(text.animate([textStates[i], away(direction)], { duration: TEXT_OUT, easing: TEXT_OUT_EASE, fill: "forwards" }));
        }
      });
      const done = () => current === run && settle();
      move.addEventListener("finish", done);
      move.addEventListener("cancel", done);
    };
    buttons.forEach((button, i) => button.addEventListener("click", () => select(i, true), { signal }));
    regions.forEach(
      (answer, i) => answer.addEventListener("beforematch", () => i !== open && select(i, false), { signal })
    );
    this.addEventListener(
      "keydown",
      (event) => {
        const current = buttons.indexOf(event.target);
        if (current < 0) return;
        if (event.key === "Enter" && event.repeat) {
          event.preventDefault();
          return;
        }
        let next;
        if (event.key === "ArrowDown") next = (current + 1) % buttons.length;
        else if (event.key === "ArrowUp") next = (current - 1 + buttons.length) % buttons.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = buttons.length - 1;
        if (next === void 0) return;
        event.preventDefault();
        buttons[next].focus();
      },
      { signal }
    );
    reduceMotion.addEventListener(
      "change",
      () => reduceMotion.matches && [...panel.getAnimations(), ...moving].forEach((animation) => animation.finish()),
      { signal }
    );
    let frame = 0;
    let width = -1;
    const fit = () => {
      if (panel.getAnimations().length) {
        stale = true;
        return;
      }
      stale = false;
      measure();
      sync();
      place();
    };
    const observer = new ResizeObserver((entries) => {
      const host = entries.find((entry) => entry.target === this);
      const widened = host !== void 0 && host.contentRect.width !== width;
      if (host) width = host.contentRect.width;
      if (panel.getAnimations().length) {
        if (widened || entries.some((entry) => entry.target !== this)) stale = true;
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    observer.observe(this);
    texts.forEach((text) => observer.observe(text));
    signal.addEventListener("abort", () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      run++;
      [...panel.getAnimations(), ...moving].forEach((animation) => animation.cancel());
      moving = [];
      sync();
    });
    measure();
    sync();
    place();
    this.toggleAttribute("data-ready", true);
  }
  disconnectedCallback() {
    this.#controller?.abort();
  }
}
const define = () => {
  if (!customElements.get("faq-panel")) customElements.define("faq-panel", FaqPanel);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", define);
else define();
