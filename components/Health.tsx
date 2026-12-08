"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { content, srcset } from "@/lib/content";
import { classes } from "@/lib/classes";
import { Orb } from "./SButton";
import { BookModal } from "./BookModal";
import { useTimetable } from "@/lib/useTimetable";
import { classOf, clock, relDay, upcoming } from "@/lib/sessions";

/* The next class on the timetable (any class), counting down to it or showing how long it has been live. */
function NextClass({ onBook }: { onBook: (slug: string, key: string) => void }) {
  const { t, now: slow } = useTimetable();
  const [now, setNow] = useState(slow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const next = upcoming(t, now, { days: 2 })[0];
  if (!next) return null;
  const cls = classOf(t, next.slug);
  const pad = (v: number) => String(v).padStart(2, "0");
  const live = now >= next.start;
  let text: string, bar: number;
  if (live) {
    const m = Math.floor((now - next.start) / 60e3);
    text = m < 1 ? "Live now, just started" : `Live now, started ${m} min ago`;
    bar = ((now - next.start) / (next.end - next.start)) * 100;
  } else {
    const s = Math.max(0, Math.floor((next.start - now) / 1000));
    text = `Starts in ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    bar = Math.max(0, Math.min(100, (1 - (next.start - now) / 86400000) * 100));
  }
  const [hm, ampm] = clock(next.time).split(" ");
  return (
    <>
      <p className="label">{live ? "Live now" : `Next class, ${relDay(next.date, now).toLowerCase()}`}</p>
      <p className="session__time">
        {hm}
        <small>{ampm}</small>
      </p>
      <p className="session__where">
        {next.name}, Google Meet, {cls?.duration || 60} min
      </p>
      <p className="session__count" aria-live="off">
        {text}
      </p>
      <div className="session__bar" aria-hidden>
        <span style={{ width: `${bar}%` }} />
      </div>
      <button className="btn btn--orb btn--full" type="button" onClick={() => onBook(next.slug, next.key)}>
        {live || next.start - now <= 30 * 60000 ? "Get the Meet link now" : "Get the Meet link"} <Orb />
      </button>
    </>
  );
}

export function Health() {
  const c = content.health;
  const { t } = useTimetable();
  const paused = new Set(t.classes.filter((x) => x.status !== "Active").map((x) => x.slug));
  const [booking, setBooking] = useState<{ slug: string; key: string } | null>(null);
  const onBook = useCallback((slug: string, key: string) => setBooking({ slug, key }), []);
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
            <NextClass onBook={onBook} />
          </div>
        </div>

        <h3 className="sub" id="classes">
          Pick your class. <span className="muted">Live on Google Meet, free for members.</span>
        </h3>
        <div className="classes-grid">
          {classes.filter((k) => !paused.has(k.slug)).map((k) => (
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
      <BookModal open={!!booking} onClose={() => setBooking(null)} slug={booking?.slug || "yoga"} session={booking?.key} />
    </section>
  );
}
