"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, debounce, easeInOut, easeOut, prefersReduced } from "@/lib/fx";

/*
  The phone: pinned for four screens. It turns, unfolds like a book and grows, with
  Health on the left screen and Wealth on the right. Closed, its cover shows the 6:30
  lock screen. Everything moves through CSS custom properties set once per frame.
*/

const lines = ["It starts at 6:30 every morning.", "Then it opens up.", "Health on the left. Wealth on the right."];
const trades = [
  { t: "06:42", side: "Buy", sym: "RELIANCE" },
  { t: "06:58", side: "Buy", sym: "ICICIBANK" },
  { t: "07:10", side: "Sell", sym: "TCS" },
];

export function FoldPhone() {
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dev = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState(0);
  const [today, setToday] = useState({ long: "Tuesday, 24 November", short: "Tue 24" });

  useEffect(() => {
    const now = new Date();
    setToday({
      long: now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }),
      short: now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }),
    });

    const s = sec.current!, st = stage.current!, d = dev.current!;
    const reduce = prefersReduced();
    const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
    let fit = 1, grow = 1, last = -1, ticking = false, li = -1;

    const apply = (p: number) => {
      const enter = easeOut(seg(p, 0, 0.1));
      const turn = seg(p, 0.08, 0.34);
      const open = easeInOut(seg(p, 0.34, 0.6));
      const big = easeInOut(seg(p, 0.68, 0.95));
      const ds = d.style;
      ds.setProperty("--op", (0.15 + enter * 0.85).toFixed(3));
      ds.setProperty("--ty", ((1 - enter) * 90).toFixed(1) + "px");
      ds.setProperty("--rx", ((1 - enter) * 16 + Math.sin(turn * Math.PI) * 6).toFixed(2) + "deg");
      ds.setProperty("--ry", (Math.sin(turn * Math.PI * 2) * 36 * (1 - turn * 0.4)).toFixed(2) + "deg");
      ds.setProperty("--fold", (-180 + open * 180).toFixed(2) + "deg");
      ds.setProperty("--tx", ((1 - open) * 150).toFixed(1) + "px");
      ds.setProperty("--ir", (34 - open * 26).toFixed(1) + "px");
      ds.setProperty("--hinge", open.toFixed(3));
      ds.setProperty("--sc", (1 + big * (grow - 1)).toFixed(3));
      st.style.setProperty("--floor", (0.6 * (1 - big * 0.7)).toFixed(3));
      const next = p < 0.3 ? 0 : p < 0.6 ? 1 : 2;
      if (next !== li) {
        li = next;
        setLine(next);
      }
    };
    const update = () => {
      ticking = false;
      if (reduce) {
        apply(0.66);
        return;
      }
      const total = s.offsetHeight - window.innerHeight;
      const p = total > 0 ? clamp(-s.getBoundingClientRect().top / total, 0, 1) : 1;
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      apply(p);
    };
    const measure = () => {
      fit = Math.min(1, (window.innerWidth - 32) / 600, (window.innerHeight - 230) / 620);
      grow = clamp(Math.min((window.innerWidth - 24) / 600, (window.innerHeight - 210) / 620) / fit, 1, 1.4);
      st.style.setProperty("--fit", fit.toFixed(3));
      last = -1;
      update();
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    const onResize = debounce(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section className="fold" id="app" aria-labelledby="fold-h" ref={sec}>
      <div className="fold__pin">
        <h2 className="fold__cap" id="fold-h">
          {lines.map((l, i) => (
            <span key={l} className={`fold__line${i === line ? " is-on" : ""}`}>
              {l}
            </span>
          ))}
        </h2>
        <div className="fold__stage" ref={stage}>
          <div className="dev" ref={dev}>
            {/* Inner left screen: Health */}
            <div className="dev__half dev__left">
              <div className="scr scr--app">
                <div className="app__top">
                  <span className="app__mark">1%</span>
                  <span>Today</span>
                  <span className="app__day">{today.short}</span>
                </div>
                <p className="app__kicker">
                  <i className="dot dot--sun" />
                  Health
                </p>
                <div className="app__card">
                  <span className="app__live">
                    <i />
                    Live now
                  </span>
                  <b>Yoga and breathwork</b>
                  <span className="app__meta">Google Meet, 6:30 to 7:15</span>
                  <span className="app__btn">Join the session</span>
                </div>
                <div className="app__row">
                  <span>30 day challenge</span>
                  <b>Day 14</b>
                </div>
                <div className="app__dots" aria-hidden>
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                    <i key={n} className={n === 14 ? "now" : n === 5 || n === 9 ? "miss" : n < 14 ? "on" : ""} />
                  ))}
                </div>
                <div className="app__stats">
                  <div>
                    <span>Streak</span>
                    <b>12</b>
                  </div>
                  <div>
                    <span>Best</span>
                    <b>21</b>
                  </div>
                  <div>
                    <span>This month</span>
                    <b>86%</b>
                  </div>
                </div>
              </div>
            </div>
            {/* Right panel: inner face is Wealth, back face is the closed cover */}
            <div className="dev__half dev__right">
              <div className="dev__face dev__inner">
                <div className="scr scr--app">
                  <div className="app__top">
                    <span />
                    <span>Example account</span>
                    <span className="app__day">Linked</span>
                  </div>
                  <p className="app__kicker">
                    <i className="dot dot--mint" />
                    Wealth
                  </p>
                  <div className="app__bal">
                    <span>Balance</span>
                    <b>₹1,24,580</b>
                    <em>Funds stay in your account</em>
                  </div>
                  <svg className="app__spark" viewBox="0 0 260 70" preserveAspectRatio="none" aria-hidden>
                    <defs>
                      <linearGradient id="foldSpark" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="#58e0a4" stopOpacity=".35" />
                        <stop offset="1" stopColor="#58e0a4" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0 58 L20 54 L38 57 L58 47 L78 49 L98 40 L118 43 L138 33 L160 36 L180 25 L202 28 L222 17 L242 19 L260 9 L260 70 L0 70Z" fill="url(#foldSpark)" />
                    <path d="M0 58 L20 54 L38 57 L58 47 L78 49 L98 40 L118 43 L138 33 L160 36 L180 25 L202 28 L222 17 L242 19 L260 9" fill="none" stroke="#58e0a4" strokeWidth="2" />
                  </svg>
                  <ul className="app__trades">
                    {trades.map((t) => (
                      <li key={t.t}>
                        <span>{t.t}</span>
                        <b className={t.side === "Sell" ? "sell" : ""}>{t.side}</b>
                        <span>{t.sym}</span>
                        <em>Mirrored</em>
                      </li>
                    ))}
                  </ul>
                  <div className="app__row">
                    <span>Profit share</span>
                    <b>50%, only on profit</b>
                  </div>
                </div>
              </div>
              <div className="dev__face dev__cover">
                <div className="scr scr--lock">
                  <div className="lock__sky" aria-hidden />
                  <span className="lock__date">{today.long}</span>
                  <b className="lock__time">6:30</b>
                  <div className="lock__note">
                    <span className="lock__icon">1%</span>
                    <div>
                      <b>
                        Healthy Wealthy <i>now</i>
                      </b>
                      <span>Morning session is live. Tap to join on Google Meet.</span>
                    </div>
                  </div>
                  <div className="lock__note">
                    <span className="lock__icon lock__icon--mint">₹</span>
                    <div>
                      <b>
                        Copy-trading <i>6:42</i>
                      </b>
                      <span>Master trade mirrored into your account.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <i className="dev__hinge" aria-hidden />
          </div>
          <i className="fold__floor" aria-hidden />
        </div>
      </div>
    </section>
  );
}
