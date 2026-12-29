"use client";

import { useCallback, useEffect, useState } from "react";
import { getClass } from "@/lib/classes";
import { Orb } from "./SButton";
import { BookModal } from "./BookModal";
import { useTimetable } from "@/lib/useTimetable";
import { classOf, clock, relDay, upcoming, type Session } from "@/lib/sessions";

/* Photo for a class: the sheet's "Image link" if set, else the class page photo, else a general one. */
function photoFor(slug: string, sheetImage?: string) {
  if (sheetImage) return sheetImage;
  const k = getClass(slug) || getClass("yoga-meditation");
  return k ? k.hero.replace("w=2400", "w=1400") : "";
}

/* Left: the next class on a photo of that class, with teacher, summary and a countdown. */
function NextCard({ next, onBook }: { next: Session; onBook: (s: Session) => void }) {
  const { t } = useTimetable();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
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
  const photo = photoFor(next.slug, cls?.image);
  const fallback = getClass(next.slug)?.summary;
  const summary = cls?.summary || fallback || "";
  return (
    <div className="session session--photo">
      {photo && <img className="session__photo" src={photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />}
      <div className="session__shade" aria-hidden />
      <p className="label">{live ? "Live now" : `Next class, ${relDay(next.date, now).toLowerCase()}`}</p>
      <p className="session__time">
        {hm}
        <small>{ampm}</small>
      </p>
      <p className="session__name">{next.name}</p>
      <p className="session__where">
        {cls?.teacher ? `with ${cls.teacher}, ` : ""}Google Meet, {cls?.duration || 60} min
      </p>
      {summary && <p className="session__summary">{summary}</p>}
      <p className="session__count" aria-live="off">
        {text}
      </p>
      <div className="session__bar" aria-hidden>
        <span style={{ width: `${bar}%` }} />
      </div>
      <button className="btn btn--orb btn--full" type="button" onClick={() => onBook(next)}>
        {live || next.start - now <= 30 * 60000 ? "Get the Meet link now" : "Get the Meet link"} <Orb />
      </button>
    </div>
  );
}

/* Right: the classes after it, grouped by day. Each row books that session. */
function Schedule({ list, onBook }: { list: Session[]; onBook: (s: Session) => void }) {
  const { t, now } = useTimetable();
  const days: { date: string; rows: Session[] }[] = [];
  for (const s of list) {
    const d = days[days.length - 1];
    if (d && d.date === s.date) d.rows.push(s);
    else days.push({ date: s.date, rows: [s] });
  }
  return (
    <div className="sched">
      <p className="label">Coming up</p>
      {!days.length && <p className="sched__empty">The next week&apos;s classes show here once the timetable is set.</p>}
      {days.map((d) => (
        <div className="sched__day" key={d.date}>
          <p className="sched__date">{relDay(d.date, now)}</p>
          <ul>
            {d.rows.map((s) => {
              const cls = classOf(t, s.slug);
              return (
                <li key={`${s.slug} ${s.key}`}>
                  <button type="button" onClick={() => onBook(s)}>
                    <span className="sched__time">{clock(s.time)}</span>
                    <span className="sched__name">
                      {s.name}
                      {cls?.teacher && <small>with {cls.teacher}</small>}
                    </span>
                    <span className="sched__go">Book</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function NextUp() {
  const { t, now, loaded } = useTimetable();
  const [booking, setBooking] = useState<{ slug: string; key: string } | null>(null);
  // The page is built ahead of time, so times are only worked out in the browser (no mismatch with the built HTML).
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const onBook = useCallback((s: Session) => setBooking({ slug: s.slug, key: s.key }), []);
  if (!ready || !loaded)
    return (
      <div className="health" aria-busy="true">
        <div className="session session--photo" />
        <div className="sched" />
      </div>
    );
  const list = upcoming(t, now, { days: 7 });
  const next = list[0];
  return (
    <div className="health">
      {next ? <NextCard next={next} onBook={onBook} /> : <div className="session" />}
      <Schedule list={list.slice(1, 9)} onBook={onBook} />
      <BookModal open={!!booking} onClose={() => setBooking(null)} slug={booking?.slug || "yoga-meditation"} session={booking?.key} />
    </div>
  );
}
