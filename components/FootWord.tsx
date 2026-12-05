"use client";

import { useEffect, useRef } from "react";
import { useMode } from "./ModeProvider";
import { debounce, fitCanvas, onVisible, pointer, prefersReduced, rgb, trackPointer } from "@/lib/fx";

/*
  The footer line, "1% better every day.", drawn in particles like the hero figure.
  The text is drawn off-screen once, a few thousand dots take their places on the letters,
  and the pointer pushes them apart; they spring back when it moves away.
  The real text stays in the page for screen readers and search engines.
*/

const TEXT = "1% better every day.";
const LINES_NARROW = ["1% better", "every day."];
// Accent shades for "1%" (Health, Wealth) and a cream ramp for the rest, top to bottom.
const ACCENT = { health: ["#ffd9a8", "#ffab6b", "#ff8f52"], wealth: ["#bff7dd", "#58e0a4", "#1f9e69"] };
const CREAM = ["#fffaf1", "#f4eee4", "#e2dbcf", "#c9c1b4", "#aaa296"];

export function FootWord() {
  const { mode } = useMode();
  const wrap = useRef<HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    modeRef.current = mode;
    redraw.current();
  }, [mode]);

  useEffect(() => {
    const el = wrap.current!, c = canvas.current!;
    const reduce = prefersReduced();
    trackPointer();

    let ctx: CanvasRenderingContext2D, w = 0, h = 0;
    let n = 0;
    let X = new Float32Array(0), Y = X, VX = X, VY = X, TX = X, TY = X, K = X;
    let G = new Uint8Array(0); // colour group per dot: 0-2 accent, 3+ cream
    let running = false, visible = false, raf = 0, dead = false, entered = false;

    const build = () => {
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize);
      const family = cs.fontFamily;
      const width = el.clientWidth;
      const lh = fs * 0.98;
      const font = `400 ${fs}px ${family}`;

      // One line if it fits, otherwise two.
      const m = document.createElement("canvas").getContext("2d")!;
      m.font = font;
      const lines = m.measureText(TEXT).width <= width ? [TEXT] : LINES_NARROW;
      const pctW = m.measureText("1%").width;
      // Each line is centred; "1%" starts where the first line starts.
      const pctX = Math.max(0, (el.clientWidth - m.measureText(lines[0]).width) / 2);

      const H = Math.ceil(lines.length * lh + fs * 0.18);
      c.style.height = `${H}px`;
      ({ ctx, w, h } = fitCanvas(c));

      // Draw the text off-screen at CSS pixel scale and read back where the ink is.
      const oc = document.createElement("canvas");
      oc.width = Math.max(1, Math.ceil(w));
      oc.height = H;
      const o = oc.getContext("2d", { willReadFrequently: true })!;
      o.font = font;
      o.textBaseline = "top";
      o.fillStyle = "#000";
      o.textAlign = "center";
      lines.forEach((l, i) => o.fillText(l, oc.width / 2, i * lh + fs * 0.04));
      const data = o.getImageData(0, 0, oc.width, oc.height).data;

      // Dot spacing: denser on big screens, capped so phones stay smooth.
      let gap = fs > 110 ? 3 : 2.5;
      const pick = () => {
        const pts: number[] = [];
        for (let y = 0; y < oc.height; y += gap)
          for (let x = 0; x < oc.width; x += gap) {
            const a = data[((y | 0) * oc.width + (x | 0)) * 4 + 3];
            if (a > 110) pts.push(x, y);
          }
        return pts;
      };
      let pts = pick();
      const cap = window.innerWidth < 760 ? 2600 : 6500;
      while (pts.length / 2 > cap) {
        gap += 0.5;
        pts = pick();
      }

      n = pts.length / 2;
      X = new Float32Array(n);
      Y = new Float32Array(n);
      VX = new Float32Array(n);
      VY = new Float32Array(n);
      TX = new Float32Array(n);
      TY = new Float32Array(n);
      K = new Float32Array(n);
      G = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const x = pts[i * 2], y = pts[i * 2 + 1];
        TX[i] = x + (Math.random() - 0.5) * gap * 0.5;
        TY[i] = y + (Math.random() - 0.5) * gap * 0.5;
        K[i] = 0.035 + Math.random() * 0.05;
        const isPct = y < lh && x >= pctX - 2 && x < pctX + pctW + 2;
        G[i] = isPct ? ((y / lh) * 3) | 0 : 3 + Math.min(CREAM.length - 1, ((y % lh) / lh) * CREAM.length) | 0;
        if (entered || reduce) {
          X[i] = TX[i];
          Y[i] = TY[i];
        } else {
          // Before the footer is seen, the dots wait as a loose scatter; they gather on entry.
          X[i] = Math.random() * w;
          Y[i] = h * 0.5 + (Math.random() - 0.5) * h * 2.2;
        }
      }
    };

    const colours = () => {
      const acc = ACCENT[modeRef.current === "wealth" ? "wealth" : "health"].map(rgb);
      const cream = CREAM.map(rgb);
      return [...acc, ...cream].map(([r, g, b]) => `rgba(${r},${g},${b},0.92)`);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const cols = colours();
      const s = window.innerWidth < 760 ? 1.6 : 1.9;
      for (let g = 0; g < cols.length; g++) {
        ctx.fillStyle = cols[g];
        for (let i = 0; i < n; i++) if (G[i] === g) ctx.fillRect(X[i], Y[i], s, s);
      }
    };
    redraw.current = () => {
      if (n && !running) draw();
    };

    const step = () => {
      const r = c.getBoundingClientRect(), mx = pointer.x - r.left, my = pointer.y - r.top;
      const R = window.innerWidth < 760 ? 60 : 110, R2 = R * R;
      for (let i = 0; i < n; i++) {
        let vx = VX[i] + (TX[i] - X[i]) * K[i], vy = VY[i] + (TY[i] - Y[i]) * K[i];
        const dx = X[i] - mx, dy = Y[i] - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2), f = (1 - d / R) * 3.2;
          vx += (dx / d) * f;
          vy += (dy / d) * f;
        }
        vx *= 0.84;
        vy *= 0.84;
        VX[i] = vx;
        VY[i] = vy;
        X[i] += vx;
        Y[i] += vy;
      }
    };

    const loop = () => {
      if (!running) return;
      step();
      draw();
      raf = requestAnimationFrame(loop);
    };
    const play = () => {
      if (running || reduce || !visible || document.hidden || dead) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    let ready = false;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      if (dead) return;
      build();
      ready = true;
      draw();
      if (visible) {
        entered = true;
        play();
      }
    });

    const stopVis = onVisible(el, (v) => {
      visible = v;
      if (v && ready) {
        entered = true;
        play();
      } else if (!v) pause();
    });
    const onResize = debounce(() => {
      if (!ready) return;
      build();
      draw();
    });
    const onVis = () => (document.hidden ? pause() : play());
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      dead = true;
      pause();
      stopVis();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <p className="foot__word" ref={wrap}>
      <span className="foot__word-text">{TEXT}</span>
      <canvas ref={canvas} aria-hidden />
    </p>
  );
}
