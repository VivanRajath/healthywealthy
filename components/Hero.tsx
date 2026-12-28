"use client";

import { useEffect, useRef, useState } from "react";
import { HeartPulse, Coins } from "lucide-react";
import { useClubDay } from "@/lib/launch";
import { useMode } from "./ModeProvider";
import { useMarket } from "./MarketProvider";
import { Orb } from "./SButton";
import { fmt, pct } from "@/lib/market";
import { img, type Mode } from "@/lib/content";
import { debounce, fitCanvas, onVisible, pointer, prefersReduced, rgb, trackPointer } from "@/lib/fx";
import { HeroOrnaments } from "./Christmas";

/*
  Particle hero. A few thousand points gather into the person holding a tree pose on
  the Health side, and into the 1% compounding curve on the Wealth side. The cursor
  pushes them apart. A dot-grid sunrise rises behind on the way in.
*/

const SW = 150;
const SH = 200;
type Figure = { aspect: number; res: number; pts: [number, number][] };

function normalise(pts: [number, number][]): Figure {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const bw = x1 - x0 || 1, bh = y1 - y0 || 1;
  return { aspect: bw / bh, res: bh, pts: pts.map(([x, y]) => [(x - x0) / bw, (y - y0) / bh]) };
}

/* The figure is read from the dark silhouette in the old hero photo. */
function sampleImage(im: HTMLImageElement): Figure | null {
  const oc = document.createElement("canvas");
  oc.width = SW;
  oc.height = SH;
  const o = oc.getContext("2d", { willReadFrequently: true })!;
  o.drawImage(im, 0, 0, SW, SH);
  let d: Uint8ClampedArray;
  try {
    d = o.getImageData(0, 0, SW, SH).data;
  } catch {
    return null;
  }
  let sum = 0;
  const lum = new Float32Array(SW * SH);
  for (let i = 0; i < SW * SH; i++) {
    lum[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
    sum += lum[i];
  }
  const thr = Math.min(70, (sum / (SW * SH)) * 0.45);
  const pts: [number, number][] = [];
  for (let y = (SH * 0.22) | 0; y < SH * 0.875; y++) for (let x = (SW * 0.24) | 0; x < SW * 0.66; x++) if (lum[y * SW + x] < thr) pts.push([x, y]);
  const frac = pts.length / (SW * SH);
  if (frac < 0.012 || frac > 0.38) return null;
  return normalise(pts);
}

/* Fallback if the photo cannot be read: a hand-drawn tree pose. */
function drawnFigure(): Figure {
  const oc = document.createElement("canvas");
  oc.width = SW;
  oc.height = SH;
  const o = oc.getContext("2d", { willReadFrequently: true })!;
  o.strokeStyle = o.fillStyle = "#000";
  o.lineCap = o.lineJoin = "round";
  const line = (w: number, ...p: number[]) => {
    o.lineWidth = w;
    o.beginPath();
    o.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) o.lineTo(p[i], p[i + 1]);
    o.stroke();
  };
  o.beginPath();
  o.ellipse(75, 40, 10, 12, 0, 0, Math.PI * 2);
  o.fill();
  line(9, 75, 50, 75, 58);
  line(22, 75, 66, 75, 108);
  line(8, 68, 62, 56, 36, 72, 8);
  line(8, 82, 62, 94, 36, 78, 8);
  line(12, 73, 110, 75, 152, 76, 194);
  line(11, 80, 112, 110, 136, 80, 150);
  line(7, 70, 196, 86, 196);
  const d = o.getImageData(0, 0, SW, SH).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (d[(y * SW + x) * 4 + 3] > 120) pts.push([x, y]);
  return normalise(pts);
}

function loadFigure(): Promise<Figure> {
  return new Promise((res) => {
    const im = new Image();
    let done = false;
    const end = (v: Figure | null) => {
      if (done) return;
      done = true;
      res(v || drawnFigure());
    };
    im.crossOrigin = "anonymous";
    im.onload = () => end(sampleImage(im));
    im.onerror = () => end(null);
    window.setTimeout(() => end(null), 3500);
    im.src = img("1447452001602-7090c7ab2db3", 600).replace("&q=80", "&h=800&q=70");
  });
}

type Engine = { setMode: (m: Mode) => void; destroy: () => void };

function createParticles(c: HTMLCanvasElement, first: Mode): Engine {
  const reduce = prefersReduced();
  const HC = ["#fff1dc", "#ffd9a8", "#ffc977", "#ffab6b", "#ff8f52", "#e8662f"].map(rgb);
  const WC = ["#eafff4", "#bff7dd", "#8af0c3", "#58e0a4", "#36c487", "#1f9e69"].map(rgb);
  const G = HC.length;
  let { ctx, w, h } = fitCanvas(c);
  let n = 0;
  let X = new Float32Array(0), Y = X, VX = X, VY = X, K = X, PH = X, T = X;
  let fig: Figure | null = null;
  let mode = first, mix = first === "wealth" ? 1 : 0, mixTo = mix;
  let running = false, visible = true, started = false, raf = 0, time = 0, dead = false;
  let open = 0, ocx = 0, ocy = 0;
  const small = () => window.innerWidth < 760;
  const count = () => (window.innerWidth < 760 ? 1700 : window.innerWidth < 1100 ? 3000 : 4200);

  const box = () => {
    if (small()) return { cx: w * 0.66, bottom: h * 0.97, height: h * 0.6 };
    return { cx: w * 0.72, bottom: h * 0.94, height: Math.min(h * 0.82, 880 * Math.max(1, w / 1680)) };
  };
  const healthTargets = () => {
    const f = fig!;
    const b = box(), fh = b.height, fw = fh * f.aspect, x0 = b.cx - fw / 2, y0 = b.bottom - fh, j = fh / f.res;
    for (let i = 0; i < n; i++) {
      const p = f.pts[(Math.random() * f.pts.length) | 0];
      T[i * 2] = x0 + p[0] * fw + (Math.random() - 0.5) * j * 1.4;
      T[i * 2 + 1] = y0 + p[1] * fh + (Math.random() - 0.5) * j * 1.4;
    }
  };
  const wealthTargets = () => {
    const b = box();
    let x0: number, bw: number;
    if (small()) {
      x0 = w * 0.06;
      bw = w * 0.88;
    } else {
      x0 = Math.max(w * 0.5, Math.min(760, w * 0.6));
      bw = w - Math.max(24, w * 0.055) - x0;
    }
    const y1 = b.bottom - b.height * 0.06, bh = b.height * 0.8;
    const top = Math.pow(1.01, 365) - 1, f = (t: number) => (Math.pow(1.01, t * 365) - 1) / top;
    const gauss = () => Math.random() + Math.random() + Math.random() - 1.5;
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      let x: number, y: number;
      if (r < 0.44) {
        const t = Math.random();
        x = x0 + t * bw;
        y = y1 - f(t) * bh + gauss() * 3.2;
      } else if (r < 0.78) {
        const t = Math.round(Math.random() * 60) / 60;
        x = x0 + t * bw;
        y = y1 - f(t) * bh * Math.pow(Math.random(), 0.7);
      } else if (r < 0.92) {
        const g = 1 + ((Math.random() * 4) | 0);
        x = x0 + (Math.round(Math.random() * 90) / 90) * bw;
        y = y1 - (g / 4) * bh;
      } else {
        x = x0 + Math.random() * bw;
        y = y1 + 2 + Math.random() * 2;
      }
      T[i * 2] = x;
      T[i * 2 + 1] = y;
    }
  };
  const targets = () => (mode === "health" ? healthTargets : wealthTargets)();

  const alloc = (spawn: "burst" | "ring" | "scatter") => {
    n = count();
    X = new Float32Array(n);
    Y = new Float32Array(n);
    VX = new Float32Array(n);
    VY = new Float32Array(n);
    K = new Float32Array(n);
    PH = new Float32Array(n);
    T = new Float32Array(n * 2);
    const vh = window.innerHeight;
    const R = Math.min(w, vh) * 0.22, cx = w / 2, cy = Math.min(h, vh) / 2;
    const reach = Math.hypot(w, vh) * 0.5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      if (spawn === "burst") {
        // Everything starts in the intro's bright point and is flung out as a spinning shell.
        X[i] = cx + (Math.random() - 0.5) * 2;
        Y[i] = cy + (Math.random() - 0.5) * 2;
        const sp = reach * (0.018 + Math.pow(Math.random(), 0.6) * 0.03);
        VX[i] = Math.cos(a) * sp - Math.sin(a) * sp * 0.35;
        VY[i] = Math.sin(a) * sp + Math.cos(a) * sp * 0.35;
      } else {
        const rr = R * (0.9 + Math.random() * 0.25);
        X[i] = spawn === "ring" ? cx + Math.cos(a) * rr : Math.random() * w;
        Y[i] = spawn === "ring" ? cy + Math.sin(a) * rr : Math.random() * h;
      }
      K[i] = 0.006 + Math.random() * 0.016;
      PH[i] = Math.random() * Math.PI * 2;
    }
    ocx = cx;
    ocy = cy;
  };

  const step = () => {
    time += 0.016;
    mix += (mixTo - mix) * 0.05;
    const r = c.getBoundingClientRect(), mx = pointer.x - r.left, my = pointer.y - r.top;
    const R = small() ? 70 : 120, R2 = R * R;
    if (open > 0) open = Math.max(0, open - 0.0085);
    const o = open, pullK = 1 - o * o * 0.97, damp = 0.86 + o * 0.11, swirl = o * 0.55;
    for (let i = 0; i < n; i++) {
      const tx = T[i * 2] + Math.sin(time * 0.9 + PH[i]) * 1.2, ty = T[i * 2 + 1] + Math.cos(time * 0.8 + PH[i]) * 1.2;
      let vx = VX[i] + (tx - X[i]) * K[i] * pullK, vy = VY[i] + (ty - Y[i]) * K[i] * pullK;
      if (swirl > 0) {
        const sx = X[i] - ocx, sy = Y[i] - ocy, sd = Math.hypot(sx, sy) || 1;
        vx += (-sy / sd) * swirl;
        vy += (sx / sd) * swirl;
      }
      const dx = X[i] - mx, dy = Y[i] - my, d2 = dx * dx + dy * dy;
      if (d2 < R2 && d2 > 0.01) {
        const d = Math.sqrt(d2), f = (1 - d / R) * 2.6;
        vx += (dx / d) * f;
        vy += (dy / d) * f;
      }
      vx *= damp;
      vy *= damp;
      VX[i] = vx;
      VY[i] = vy;
      X[i] += vx;
      Y[i] += vy;
    }
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const alpha = small() ? 0.42 : 0.78, s = small() ? 1.5 : 1.7;
    for (let g = 0; g < G; g++) {
      const a = HC[g], b = WC[g];
      ctx.fillStyle = `rgba(${(a[0] + (b[0] - a[0]) * mix) | 0},${(a[1] + (b[1] - a[1]) * mix) | 0},${(a[2] + (b[2] - a[2]) * mix) | 0},${alpha})`;
      for (let i = g; i < n; i += G) ctx.fillRect(X[i], Y[i], s, s);
    }
    if (open > 0.55) {
      const k = (open - 0.55) / 0.45, gr = Math.min(w, h) * (0.05 + (1 - k) * 0.25);
      const g = ctx.createRadialGradient(ocx, ocy, 0, ocx, ocy, gr);
      g.addColorStop(0, `rgba(255,248,236,${k * k})`);
      g.addColorStop(0.3, `rgba(255,201,119,${k * 0.35})`);
      g.addColorStop(1, "rgba(255,143,82,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ocx, ocy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };
  const settle = () => {
    for (let i = 0; i < n; i++) {
      X[i] = T[i * 2];
      Y[i] = T[i * 2 + 1];
    }
    mix = mixTo;
    draw();
  };
  const loop = () => {
    if (!running) return;
    step();
    draw();
    raf = requestAnimationFrame(loop);
  };
  const play = () => {
    if (running || reduce || !started || !visible || document.hidden || dead) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const onResize = debounce(() => {
    ({ ctx, w, h } = fitCanvas(c));
    if (!fig) return;
    if (count() !== n) alloc("scatter");
    targets();
    if (reduce) settle();
  });
  const onVis = () => (document.hidden ? pause() : play());
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVis);
  const stopVis = onVisible(c, (v) => {
    visible = v;
    if (v) play();
    else pause();
  });

  const figReady = loadFigure().then((f) => {
    fig = f;
  });
  // No intro screen any more: the particles form the figure as soon as it has loaded.
  const burst = false;
  {
    figReady.then(() => {
      if (dead) return;
      ({ ctx, w, h } = fitCanvas(c));
      alloc(burst ? "burst" : "ring");
      targets();
      started = true;
      if (burst && !reduce) open = 1;
      if (reduce) settle();
      else play();
    });
  }

  return {
    setMode(m) {
      if (m === mode) return;
      mode = m;
      mixTo = m === "wealth" ? 1 : 0;
      if (!started) {
        mix = mixTo;
        return;
      }
      targets();
      for (let i = 0; i < n; i++) {
        VX[i] += (Math.random() - 0.5) * 14;
        VY[i] += (Math.random() - 0.5) * 14;
      }
      if (reduce) settle();
    },
    destroy() {
      dead = true;
      pause();
      stopVis();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}

/* What is on today, under the headline. The Wealth side shows the market. */
function Facts() {
  const { mode } = useMode();
  const { gold, live, open } = useMarket();
  const c = pct(gold);
  const facts =
    mode === "health"
      ? [
          { k: "Joining fee", v: "₹0" },
          { k: "Live, every morning", v: "5:30 am" },
        ]
      : [
          { k: live ? (open ? "Gold, USD per oz, live" : "Gold, USD per oz, at close") : "Gold, USD per oz", ...(live ? { v: "$" + fmt(gold.price), d: `${c >= 0 ? "+" : ""}${c.toFixed(2)}%`, up: c >= 0 } : { v: "Loading" }) },
          { k: "Profit share", v: "50%" },
          { k: "Other fees", v: "None" },
        ];
  return (
    <dl className="hero__facts" aria-live="off">
      {facts.map((f) => (
        <div key={f.k}>
          <dt>{f.k}</dt>
          <dd>
            {f.v}
            {"d" in f && <small className={f.up ? "is-up" : "is-down"}>{f.d}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Hero() {
  const { mode, setMode } = useMode();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const day = useClubDay();

  useEffect(() => {
    trackPointer();
    engine.current = createParticles(canvas.current!, document.documentElement.dataset.mode === "wealth" ? "wealth" : "health");
    return () => engine.current?.destroy();
  }, []);

  useEffect(() => {
    engine.current?.setMode(mode);
  }, [mode]);

  const sides: { id: Mode; label: string; Icon: typeof HeartPulse }[] = [
    { id: "health", label: "Health", Icon: HeartPulse },
    { id: "wealth", label: "Wealth", Icon: Coins },
  ];

  return (
    <section className={`hero${mode === "wealth" ? " is-wealth" : ""}`} id="top">
      <i className="hero__sun" aria-hidden />
      <canvas className="hero__canvas" ref={canvas} aria-hidden />
      <HeroOrnaments />
      <div className="wrap hero__wrap">
        <div className="hero__text">
          <p className="pill">
            <span className="live-dot" aria-hidden />
            <span>
              {day > 0 ? (
                <>
                  Day <b>{day}</b>, live every morning at 5:30 am
                </>
              ) : (
                <>
                  Day <b>1</b> starts 1 January, 5:30 am
                </>
              )}
            </span>
          </p>
          <h1 className="h1">
            1% better, every day.
            <br />
            <span className="muted">Healthier and wealthier.</span>
          </h1>
          <p className="lead">Free live yoga on Google Meet every morning. Copy-trading into your own account for a 50% profit share, and nothing else.</p>
          <div className="btn-row">
            <a className="btn btn--orb" href="#join">
              Join tomorrow’s session <Orb />
            </a>
            <a className="btn btn--ghost" href="#wealth" onClick={() => setMode("wealth")}>
              See copy-trading
            </a>
          </div>
        </div>
        <div className="hero__switch" role="radiogroup" aria-label="Show a side">
          {sides.map(({ id, label, Icon }) => (
            <button key={id} type="button" role="radio" aria-checked={mode === id} className={`seg${mode === id ? " is-on" : ""}`} data-side={id} onClick={() => setMode(id)}>
              <Icon size={15} strokeWidth={2} aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <Facts />
      </div>
      <p className="hero__hint" aria-hidden>
        {mode === "wealth" ? "Move your cursor through the curve" : "Move your cursor through her"}
      </p>
    </section>
  );
}
