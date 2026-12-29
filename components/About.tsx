"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useMode } from "./ModeProvider";
import { ease } from "./Motion";
import { img, srcset, type Mode } from "@/lib/content";
import { classes } from "@/lib/classes";

/* About the club: two tall photo panels, one per side, then three figures that count up. */

const sides: { mode: Mode; num: string; label: string; title: string; text: string; src: string; alt: string; cta: string; href: string }[] = [
  {
    mode: "health",
    num: "01",
    label: "Free live sessions",
    title: "Health",
    text: "Yoga and meditation every morning on Google Meet, then a short session for the mind. Any level, no fee.",
    src: img("1544367567-0f2fcb009e0b", 1400),
    alt: "A woman holding a yoga lunge at sunrise",
    cta: "Explore health",
    href: "#health",
  },
  {
    mode: "wealth",
    num: "02",
    label: "Copy-trading",
    title: "Wealth",
    text: "Master trades copied into your own account. Your money never leaves it. 50% profit share, nothing else.",
    src: img("1559526324-4b87b5e36e44", 1400),
    alt: "A laptop showing a trading account",
    cta: "Explore wealth",
    href: "#wealth",
  },
];

const figures = [
  { to: classes.length, prefix: "", suffix: "", label: "Live classes" },
  { to: 0, prefix: "₹", suffix: "", label: "Joining fee" },
  { to: 50, prefix: "", suffix: "%", label: "Profit share, nothing else" },
];

function Count({ to, prefix, suffix }: { to: number; prefix: string; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setV(to);
      return;
    }
    const c = animate(0, to, { duration: 1.4, ease, onUpdate: (n) => setV(Math.round(n)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return (
    <span ref={ref}>
      {prefix}
      {v}
      {suffix}
    </span>
  );
}

export function About() {
  const { setMode } = useMode();
  return (
    <section className="section" id="about">
      <div className="wrap">
        <p className="eyebrow">About the club</p>
        <h2 className="h2">
          One club with two sides.
          <br />
          <span className="muted">Each takes a few minutes a day.</span>
        </h2>
        <div className="sides">
          {sides.map((s) => (
            <a key={s.mode} className={`side side--${s.mode}`} href={s.href} onClick={() => setMode(s.mode)}>
              <img src={s.src} srcSet={srcset(s.src)} sizes="(max-width: 900px) 100vw, 50vw" alt={s.alt} loading="lazy" decoding="async" />
              <div className="side__body">
                <span className="side__num">
                  {s.num} / {s.label}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="side__go">
                  {s.cta}
                  <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden />
                </span>
              </div>
            </a>
          ))}
        </div>
        <dl className="figures">
          {figures.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>
                <Count to={f.to} prefix={f.prefix} suffix={f.suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
