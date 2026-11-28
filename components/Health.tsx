"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { content, srcset } from "@/lib/content";
import { classes } from "@/lib/classes";
import { Orb } from "./SButton";

/* Counts down to the next 6:30 am IST session (01:00 UTC), or shows how long it has been live. */
function Countdown() {
  const [state, setState] = useState({ text: "Starts in --:--:--", bar: 0 });
  useEffect(() => {
    const LEN = 45 * 60e3, DAY = 864e5;
    const pad = (v: number) => String(v).padStart(2, "0");
    const tick = () => {
      const now = Date.now(), d = new Date(now);
      let start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 1, 0, 0);
      if (now >= start && now < start + LEN) {
        const m = Math.floor((now - start) / 60e3);
        setState({ text: m < 1 ? "Live now, just started" : `Live now, started ${m} min ago`, bar: ((now - start) / LEN) * 100 });
        return;
      }
      if (now >= start + LEN) start += DAY;
      const diff = start - now, s = Math.floor(diff / 1000);
      setState({ text: `Starts in ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`, bar: (1 - diff / DAY) * 100 });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <>
      <p className="session__count" aria-live="off">
        {state.text}
      </p>
      <div className="session__bar" aria-hidden>
        <span style={{ width: `${state.bar}%` }} />
      </div>
    </>
  );
}

export function Health() {
  const c = content.health;
  return (
    <section className="section" id="health">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">Health</p>
        <h2 className="h2">
          {c.pillarsHeading}
          <br />
          <span className="muted">{c.pillarsSub}</span>
        </h2>
        <div className="health">
          <ul className="feats">
            {c.pillars.map((p) => {
              const Icon = p.icon;
              return (
                <li key={p.title}>
                  <span className="feats__icon">
                    <Icon size={20} strokeWidth={1.7} aria-hidden />
                  </span>
                  <h3>{p.title}</h3>
                  <p>
                    {p.line} {p.detail}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="session">
            <div className="session__glow" aria-hidden />
            <p className="label">Today’s session</p>
            <p className="session__time">
              6:30<small>am</small>
            </p>
            <p className="session__where">Google Meet, Morning flow, 45 min</p>
            <Countdown />
            <a className="btn btn--orb btn--full" href="#join">
              Get the Meet link <Orb />
            </a>
          </div>
        </div>

        <h3 className="sub" id="classes">
          Pick your class. <span className="muted">Six live classes, free for members.</span>
        </h3>
        <div className="classes-grid">
          {classes.map((k) => (
            <a key={k.slug} className="klass" href={`/classes/${k.slug}/`}>
              <span className="klass__img">
                <img src={k.hero.replace("w=2400", "w=900")} srcSet={srcset(k.hero)} sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw" alt={k.heroAlt} loading="lazy" decoding="async" />
              </span>
              <span className="klass__body">
                <span className="klass__name">
                  {k.name}
                  <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden />
                </span>
                <span className="klass__line">{k.tagline}</span>
                <span className="meta">
                  <span>
                    <Clock size={13} aria-hidden /> {k.facts.duration}
                  </span>
                  <i className="int" role="img" style={{ "--i": k.facts.intensity } as React.CSSProperties} aria-label={`Intensity ${k.facts.intensity} of 5`} />
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
