"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { ease } from "./Motion";
import { RocketAnchor } from "./StoryRocket";
import { useMode } from "./ModeProvider";
import { img, srcset, type Mode } from "@/lib/content";

/*
  About us, laid out as two engines side by side between thin guide lines:
  01 Health and 02 Wealth. Each photo is uncovered from the bottom up as it comes into
  view and drifts slowly inside its frame; its label, title and words then rise in turn.
*/

const sides: { mode: Mode; num: string; label: string; title: string; text: string; src: string; alt: string; cta: string }[] = [
  {
    mode: "health",
    num: "01",
    label: "Free live sessions",
    title: "Health",
    text: "Yoga and exercise every morning on Google Meet. 30 to 60 minutes, any level, no fee.",
    src: img("1518611012118-696072aa579a", 1400),
    alt: "A group exercising together on mats in a bright studio",
    cta: "Explore Health",
  },
  {
    mode: "wealth",
    num: "02",
    label: "Copy-trading",
    title: "Wealth",
    text: "Master trades copied into your own account. Your money never leaves it. 50% profit share, nothing else.",
    src: img("1559526324-4b87b5e36e44", 1400),
    alt: "A laptop showing a trading dashboard on a desk",
    cta: "Explore Wealth",
  },
];

const lines = ["Small steps.", "Done every day.", "Healthier and wealthier."];

const figures = [
  { to: 6, prefix: "", suffix: "", label: "live classes" },
  { to: 0, prefix: "₹", suffix: "", label: "joining fee" },
  { to: 50, prefix: "", suffix: "%", label: "profit share, nothing else" },
];

/* Number that counts up once when it comes into view. */
function Count({ to, prefix, suffix }: { to: number; prefix: string; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  // Starts at 0 on the server and in the browser alike, so hydration matches.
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

/* Heading in three lines, each rising out of its own mask; the first line is muted. */
function Heading() {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  return (
    <h2 ref={ref} className="about2__title" aria-label={lines.join(" ")}>
      {lines.map((l, i) => (
        <span key={l} className={`about2__line${i === 0 ? " is-muted" : ""}`} aria-hidden>
          <motion.span
            initial={reduce ? false : { y: "110%" }}
            animate={reduce || inView ? { y: "0%" } : undefined}
            transition={{ duration: 1, delay: i * 0.12, ease }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </h2>
  );
}

function Side({ side, index }: { side: (typeof sides)[number]; index: number }) {
  const { setMode } = useMode();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const shown = reduce || inView;
  // The photo drifts slowly inside its frame while the page scrolls past.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-6%", "6%"]);
  const delay = index * 0.15;
  const rise = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: shown ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.8, delay: delay + d, ease },
  });

  return (
    <article ref={ref} className={`aside aside--${side.mode}`}>
      <a href="#plans" className="aside__img" onClick={() => setMode(side.mode)} aria-label={side.cta}>
        <i className="aside__dot is-tl" />
        <i className="aside__dot is-tr" />
        <i className="aside__dot is-bl" />
        <i className="aside__dot is-br" />
        <motion.span
          className="aside__frame"
          initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
          animate={shown ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
          transition={{ duration: 1.2, delay, ease }}
        >
          <motion.img src={side.src} srcSet={srcset(side.src)} sizes="(max-width: 900px) 100vw, 45vw" alt={side.alt} loading="lazy" decoding="async" style={{ y }} />
        </motion.span>
      </a>
      <div className="aside__body">
        <motion.span className="aside__label" {...rise(0.35)}>
          {side.num} / {side.label}
        </motion.span>
        <motion.h3 className="aside__title" {...rise(0.45)}>
          {side.title}
        </motion.h3>
        <motion.p className="aside__text" {...rise(0.55)}>
          {side.text}
        </motion.p>
        <motion.a href="#plans" className="aside__go" onClick={() => setMode(side.mode)} {...rise(0.65)}>
          {side.cta}
          <span aria-hidden>
            <ArrowUpRight size={16} strokeWidth={1.8} />
          </span>
        </motion.a>
      </div>
    </article>
  );
}

export function About() {
  const reduce = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  const gridIn = useInView(grid, { once: true, margin: "-10% 0px" });

  return (
    <section className="about2" id="about">
      <span className="ghost" data-speed="0.35" aria-hidden>
        {"1%"}
      </span>
      <div className="about2__inner">
        <div className="about2__head">
          <RocketAnchor id="about" className="ra-about" rotate={18} />
          <span className="about2__eyebrow">
            <span className="marker" />
            About us
          </span>
          <Heading />
          <p className="about2__sub">One club with two sides, for your body and your money. Each takes a few minutes a day.</p>
        </div>

        <div className="about2__grid" ref={grid}>
          {/* Guide lines that draw down as the grid comes into view. */}
          {["g1", "g2", "g3"].map((g, i) => (
            <motion.span
              key={g}
              className={`about2__guide ${g}`}
              aria-hidden
              initial={reduce ? false : { scaleY: 0 }}
              animate={reduce || gridIn ? { scaleY: 1 } : undefined}
              transition={{ duration: 1.6, delay: i * 0.1, ease }}
            />
          ))}
          {sides.map((s, i) => (
            <Side key={s.mode} side={s} index={i} />
          ))}
        </div>

        <dl className="about2__figures">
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
