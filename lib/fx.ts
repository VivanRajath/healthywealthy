"use client";

/*
  Small helpers shared by the canvas scenes (intro, hero particles, the 1% chart and the
  closing dot field). One pointer listener for the whole page, a canvas sizer that respects
  the screen's pixel density, and a visibility watcher so nothing draws off screen.
*/

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export const pointer = { x: -9999, y: -9999 };
let tracking = false;
export function trackPointer() {
  if (tracking || typeof window === "undefined") return;
  tracking = true;
  const away = () => {
    pointer.x = pointer.y = -9999;
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true }
  );
  document.addEventListener("pointerleave", away);
  window.addEventListener("blur", away);
}

export function fitCanvas(c: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const r = c.getBoundingClientRect();
  const w = Math.max(1, r.width);
  const h = Math.max(1, r.height);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export function onVisible(el: Element, cb: (v: boolean) => void, threshold = 0) {
  if (!("IntersectionObserver" in window)) {
    cb(true);
    return () => {};
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold });
  io.observe(el);
  return () => io.disconnect();
}

export function debounce(fn: () => void, ms = 150) {
  let t = 0;
  return () => {
    window.clearTimeout(t);
    t = window.setTimeout(fn, ms);
  };
}

export const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/*
  The intro and the hero talk through this: the intro says when the page opens and
  whether it opens with the burst; the hero starts its particles then.
*/
type Reveal = { burst: boolean };
declare global {
  interface Window {
    __hwReveal?: Reveal;
  }
}
export function announceReveal(burst: boolean) {
  window.__hwReveal = { burst };
  window.dispatchEvent(new CustomEvent<Reveal>("hw:reveal", { detail: { burst } }));
}
export function whenRevealed(cb: (r: Reveal) => void) {
  if (window.__hwReveal) {
    cb(window.__hwReveal);
    return () => {};
  }
  const on = (e: Event) => cb((e as CustomEvent<Reveal>).detail);
  window.addEventListener("hw:reveal", on, { once: true });
  return () => window.removeEventListener("hw:reveal", on);
}
