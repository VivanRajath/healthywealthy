"use client";

import { useEffect, useRef, useState } from "react";
import { useMode } from "./ModeProvider";
import { announceReveal, clamp, debounce, easeOut, fitCanvas, pointer, prefersReduced, trackPointer } from "@/lib/fx";
import type { Mode } from "@/lib/content";

/*
  Opening: a ring of particles counts up to 100, settles into a dot grid that reacts to
  the cursor, and asks how you would like to begin. The answer sets the site's side
  (Health or Wealth). Leaving, the dots scatter, collapse into one bright point and burst
  into the hero. Shown once per visit; the boot script in the layout hides it on repeat views.
*/
export function Intro() {
  const { setMode } = useMode();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [stage, setStage] = useState<"load" | "ask" | "leaving" | "done">("load");
  const [countOut, setCountOut] = useState(false);
  const firstChoice = useRef<HTMLButtonElement>(null);
  // Set by the animation once it is running, so a choice can start the exit sequence.
  const beginOut = useRef<((cb: () => void) => void) | null>(null);
  const leaving = useRef(false);

  const open = (burst: boolean) => {
    const html = document.documentElement;
    html.classList.remove("is-loading");
    html.classList.add("is-ready");
    setStage("done");
    announceReveal(burst);
  };

  const finish = (choice: Mode, instant = false) => {
    if (leaving.current) return;
    leaving.current = true;
    try {
      sessionStorage.setItem("hw-seen", "1");
    } catch {}
    setMode(choice);
    if (instant || !beginOut.current) return open(false);
    setStage("leaving");
    beginOut.current(() => open(true));
  };

  useEffect(() => {
    const html = document.documentElement;
    if (html.classList.contains("intro-seen") || prefersReduced()) {
      leaving.current = true;
      open(false);
      return;
    }
    html.classList.add("is-loading");
    trackPointer();

    const c = canvas.current!;
    let { ctx, w, h } = fitCanvas(c);
    const n = window.innerWidth < 760 ? 700 : 1400;
    const A = new Float32Array(n), RR = new Float32Array(n), SP = new Float32Array(n);
    const X = new Float32Array(n), Y = new Float32Array(n), GX = new Float32Array(n), GY = new Float32Array(n), KK = new Float32Array(n);
    let phase: "load" | "grid" | "out" = "load";
    const t0 = performance.now();
    let raf = 0;
    let alive = true;
    let outAt = 0;
    let onOut: (() => void) | null = null;

    const lattice = () => {
      const sp = Math.sqrt((w * h) / n), cols = Math.ceil(w / sp) + 1, rows = Math.ceil(h / sp) + 1;
      const ox = (w - (cols - 1) * sp) / 2, oy = (h - (rows - 1) * sp) / 2;
      const cells: [number, number][] = [];
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) cells.push([ox + q * sp, oy + r * sp]);
      for (let i = cells.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [cells[i], cells[j]] = [cells[j], cells[i]];
      }
      for (let i = 0; i < n; i++) {
        const p = cells[i % cells.length];
        GX[i] = p[0];
        GY[i] = p[1];
      }
    };
    const R0 = () => Math.min(w, h) * 0.2;
    for (let i = 0; i < n; i++) {
      A[i] = Math.random() * Math.PI * 2;
      RR[i] = 0.82 + Math.random() * 0.36 + (Math.random() < 0.08 ? Math.random() * 0.6 : 0);
      SP[i] = (0.0025 + Math.random() * 0.006) * (Math.random() < 0.5 ? 1 : 1.4);
      KK[i] = 0.03 + Math.random() * 0.05;
      X[i] = w / 2 + Math.cos(A[i]) * RR[i] * R0();
      Y[i] = h / 2 + Math.sin(A[i]) * RR[i] * R0();
    }
    lattice();
    const onResize = debounce(() => {
      ({ ctx, w, h } = fitCanvas(c));
      lattice();
    });
    window.addEventListener("resize", onResize);

    const frame = (now: number) => {
      if (!alive) return;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = R0();
      if (phase === "load") {
        const p = clamp((now - t0) / 2600, 0, 1), e = easeOut(p);
        if (count.current) count.current.textContent = String(Math.floor(e * 100)).padStart(3, "0");
        const lit = e * n;
        for (let i = 0; i < n; i++) {
          A[i] += SP[i] * (1 + e * 1.5);
          const r = RR[i] * R * (1 + Math.sin(now / 600 + i) * 0.015);
          X[i] = cx + Math.cos(A[i]) * r;
          Y[i] = cy + Math.sin(A[i]) * r;
          const on = i < lit;
          ctx.fillStyle = on ? "rgba(255,214,170,.85)" : "rgba(255,255,255,.16)";
          ctx.fillRect(X[i], Y[i], on ? 1.8 : 1.2, on ? 1.8 : 1.2);
        }
        if (p >= 1) {
          phase = "grid";
          window.setTimeout(() => setCountOut(true), 200);
          window.setTimeout(() => setStage((s) => (s === "load" ? "ask" : s)), 650);
        }
      } else if (phase === "out") {
        const t = now - outAt;
        if (t < 380) {
          // Scatter: the dots drift outward and twinkle.
          const k = t / 380;
          for (let i = 0; i < n; i++) {
            X[i] += (X[i] - cx) * 0.012 + Math.sin(i * 12.9 + now / 90) * 0.6;
            Y[i] += (Y[i] - cy) * 0.012 + Math.cos(i * 7.3 + now / 110) * 0.6;
            ctx.fillStyle = `rgba(255,236,214,${0.25 + 0.5 * k * ((i % 3) / 2)})`;
            ctx.fillRect(X[i], Y[i], 1.5, 1.5);
          }
        } else {
          // Collapse into one bright point.
          const k = clamp((t - 380) / 620, 0, 1), pull = 0.05 + k * k * 0.3;
          for (let i = 0; i < n; i++) {
            const dx = cx - X[i], dy = cy - Y[i];
            X[i] += dx * pull - dy * 0.035 * (1 - k);
            Y[i] += dy * pull + dx * 0.035 * (1 - k);
            ctx.fillStyle = `rgba(255,${(220 + k * 30) | 0},${(190 + k * 50) | 0},${0.4 + k * 0.5})`;
            ctx.fillRect(X[i], Y[i], 1.6, 1.6);
          }
          const gr = 6 + k * k * Math.min(w, h) * 0.05;
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr * 3);
          g.addColorStop(0, `rgba(255,248,236,${0.25 + k * 0.75})`);
          g.addColorStop(0.25, `rgba(255,201,119,${k * 0.45})`);
          g.addColorStop(1, "rgba(255,143,82,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, gr * 3, 0, Math.PI * 2);
          ctx.fill();
          if (k >= 1 && onOut) {
            const cb = onOut;
            onOut = null;
            cb();
          }
        }
      } else {
        // The grid, pushed aside and lit around the cursor.
        const mx = pointer.x, my = pointer.y, RG = 170;
        for (let i = 0; i < n; i++) {
          let tx = GX[i], ty = GY[i];
          const dx = tx - mx, dy = ty - my, d = Math.sqrt(dx * dx + dy * dy);
          let glow = 0;
          if (d < RG) {
            glow = 1 - d / RG;
            const push = glow * 14;
            tx += (dx / (d || 1)) * push;
            ty += (dy / (d || 1)) * push;
          }
          X[i] += (tx - X[i]) * KK[i];
          Y[i] += (ty - Y[i]) * KK[i];
          const s = 1.3 + glow * 1.8;
          ctx.fillStyle = glow > 0 ? `rgba(255,${(190 + glow * 40) | 0},${(140 + glow * 40) | 0},${0.22 + glow * 0.75})` : "rgba(255,255,255,.2)";
          ctx.fillRect(X[i] - s / 2, Y[i] - s / 2, s, s);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    beginOut.current = (cb) => {
      phase = "out";
      outAt = performance.now();
      onOut = cb;
    };
    raf = requestAnimationFrame(frame);

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish("health");
    window.addEventListener("keydown", onKey);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus the first choice once the question appears, so the keyboard can answer at once.
  useEffect(() => {
    if (stage === "ask") firstChoice.current?.focus({ preventScroll: true });
  }, [stage]);

  // The overlay fades out over 0.9s, then leaves the page entirely.
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (stage !== "done") return;
    const t = window.setTimeout(() => setGone(true), 900);
    return () => window.clearTimeout(t);
  }, [stage]);
  if (gone) return null;

  return (
    <div className={`intro${stage === "done" ? " is-done" : ""}`} ref={root} aria-label="Welcome" role="dialog" aria-modal={stage !== "done"}>
      <canvas className="intro__canvas" ref={canvas} aria-hidden />
      {stage === "load" && (
        <div className={`intro__count${countOut ? " is-out" : ""}`} aria-hidden>
          <span ref={count}>000</span>
        </div>
      )}
      {stage !== "load" && (
        <div className={`intro__ask is-in${stage === "leaving" || stage === "done" ? " is-leaving" : ""}`}>
          <p className="eyebrow eyebrow--c">1% Daily, Healthy Wealthy</p>
          <h2 className="intro__title">
            How would you like
            <br />
            to begin your day?
          </h2>
          <div className="intro__choices">
            <button ref={firstChoice} className="choice" data-side="health" type="button" onClick={() => finish("health")}>
              <span className="choice__dot choice__dot--sun" />
              <span className="choice__name">Health</span>
              <span className="choice__sub">Free live yoga, every morning at 6:30</span>
            </button>
            <button className="choice" data-side="wealth" type="button" onClick={() => finish("wealth")}>
              <span className="choice__dot choice__dot--mint" />
              <span className="choice__name">Wealth</span>
              <span className="choice__sub">Copy-trading. Your money stays yours</span>
            </button>
          </div>
          <button className="intro__skip" type="button" onClick={() => finish("health")}>
            Skip intro
          </button>
        </div>
      )}
    </div>
  );
}
