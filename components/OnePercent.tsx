"use client";

import { useEffect, useRef } from "react";
import { clamp, debounce, fitCanvas, prefersReduced } from "@/lib/fx";

/*
  Why 1%: pinned for three screens. Scrolling walks a year day by day, drawing 1.01 to the
  power of the day against 0.99 to the power of the day. It is the arithmetic of a habit,
  and the copy says so, so it never reads as a return figure.
*/
export function OnePercent() {
  const sec = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dayEl = useRef<HTMLElement>(null);
  const upEl = useRef<HTMLElement>(null);
  const downEl = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = sec.current!, c = canvas.current!;
    const reduce = prefersReduced();
    let { ctx, w, h } = fitCanvas(c);
    let last = -1;
    const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#ff8f52";
    const accent2 = () => getComputedStyle(document.documentElement).getPropertyValue("--accent-2").trim() || "#ffc977";

    const draw = (day: number) => {
      ctx.clearRect(0, 0, w, h);
      const a1 = accent(), a2 = accent2();
      const pl = 52, pr = 28, pt = 28, pb = 40, cw = w - pl - pr, ch = h - pt - pb;
      const X = (d: number) => pl + (d / 365) * cw, Y = (v: number) => pt + ch - (v / 40) * ch;
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = "middle";
      for (let v = 0; v <= 40; v += 10) {
        ctx.strokeStyle = "rgba(255,255,255,.07)";
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.moveTo(pl, Y(v));
        ctx.lineTo(w - pr, Y(v));
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.textAlign = "right";
        ctx.fillText(v + "×", pl - 10, Y(v));
      }
      ctx.setLineDash([]);
      ctx.textAlign = "center";
      [1, 100, 200, 300, 365].forEach((d) => ctx.fillText(d === 1 ? "Day 1" : String(d), X(d), h - pb / 2));

      // Area under the 1% curve, a faint wash of the side's colour.
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      for (let d = 0; d <= day; d++) ctx.lineTo(X(d), Y(Math.pow(1.01, d)));
      ctx.lineTo(X(day), Y(0));
      ctx.closePath();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = a1;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      for (let d = 0; d <= day; d++) {
        const x = X(d), y = Y(Math.pow(1.01, d));
        if (d) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      const lg = ctx.createLinearGradient(X(0), 0, X(365), 0);
      lg.addColorStop(0, a1);
      lg.addColorStop(1, a2);
      ctx.strokeStyle = lg;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      for (let d = 0; d <= day; d++) {
        const x = X(d), y = Y(Math.pow(0.99, d));
        if (d) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,255,255,.4)";
      ctx.lineWidth = 2;
      ctx.stroke();

      const up = Math.pow(1.01, day), dn = Math.pow(0.99, day);
      ([
        [up, a2, 0.18],
        [dn, "rgba(255,255,255,.6)", 0.08],
      ] as const).forEach(([v, col, halo]) => {
        ctx.beginPath();
        ctx.arc(X(day), Y(v), 11, 0, Math.PI * 2);
        ctx.globalAlpha = halo;
        ctx.fillStyle = col;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(X(day), Y(v), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      });
    };

    const update = (force = false) => {
      let day = 365;
      if (!reduce) {
        const total = s.offsetHeight - window.innerHeight;
        day = total > 0 ? Math.round(clamp(-s.getBoundingClientRect().top / total, 0, 1) * 364) + 1 : 365;
      }
      if (day === last && !force) return;
      last = day;
      draw(day);
      if (dayEl.current) dayEl.current.textContent = String(day);
      if (upEl.current) upEl.current.textContent = Math.pow(1.01, day).toFixed(2) + "×";
      if (downEl.current) downEl.current.textContent = Math.pow(0.99, day).toFixed(2) + "×";
    };

    const size = () => {
      ({ ctx, w, h } = fitCanvas(c));
      update(true);
    };
    size();
    const onResize = debounce(size);
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };
    // Redraw in the other side's colours when the side changes.
    const mo = new MutationObserver(() => update(true));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section className="math" id="math" ref={sec}>
      <div className="math__pin">
        <div className="wrap math__grid">
          <div>
            <p className="eyebrow">Why 1%</p>
            <h2 className="h2">
              Small gains, added daily.
              <br />
              <span className="muted">No crash plans.</span>
            </h2>
            <p className="body">
              Be 1% better than yesterday. Keep it up for a year and it compounds to almost 38 times where you started. Slip 1% a day and almost nothing
              is left.
            </p>
            <div className="math__readout">
              <div>
                <span className="label">Day</span>
                <b ref={dayEl}>1</b>
              </div>
              <div className="up">
                <span className="label">1.01 × itself</span>
                <b ref={upEl}>1.01×</b>
              </div>
              <div className="down">
                <span className="label">0.99 × itself</span>
                <b ref={downEl}>0.99×</b>
              </div>
            </div>
            <p className="math__note">The arithmetic of a daily habit, not a forecast of trading returns.</p>
          </div>
          <div className="math__chart">
            <canvas ref={canvas} role="img" aria-label="Chart: 1.01 to the power of 365 grows to 37.8, while 0.99 to the power of 365 falls to 0.03" />
          </div>
        </div>
      </div>
    </section>
  );
}
