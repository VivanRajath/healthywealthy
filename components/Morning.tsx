"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTimetable } from "@/lib/useTimetable";
import { classOf, clock, hhmm, relDay, upcoming, parseTime, type Session } from "@/lib/sessions";
import { routine } from "@/lib/routine";
import { getClass } from "@/lib/classes";
import { BookModal } from "./BookModal";
import { Orb } from "./SButton";

/*
  The morning timetable on the Health section, and the way to book from it.
  Fixed parts (wake up, fresh up, trading awareness) come from lib/routine.ts; every bookable
  session comes from the Google Sheet for the chosen day. Sessions that share a start time are
  shown as a choice of one. Steps marked ifNoSession stand in when the sheet has nothing at that minute.
  Top: the "dawn bar", 5:00 to 7:00 drawn as the sky getting lighter, one segment per part.
*/

type Row =
  | { kind: "fixed"; from: number; to?: number; title: string; text: string }
  | { kind: "one"; from: number; to: number; s: Session }
  | { kind: "pick"; from: number; to: number; list: Session[] };

const t12 = (mins: number) => clock(hhmm(mins)).replace(/ (am|pm)$/, "");
const nameOf = (r: Row) => (r.kind === "fixed" ? r.title : r.kind === "one" ? r.s.name : "Your choice");

export function Morning() {
  const { t, now, loaded } = useTimetable();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [day, setDay] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [booking, setBooking] = useState<{ slug: string; key: string } | null>(null);
  const onBook = useCallback((s: Session) => setBooking({ slug: s.slug, key: s.key }), []);

  const list = useMemo(() => (ready && loaded ? upcoming(t, now, { days: 7 }) : []), [ready, loaded, t, now]);
  const days = useMemo(() => [...new Set(list.map((s) => s.date))], [list]);
  const chosen = day && days.includes(day) ? day : days[0];

  const rows = useMemo<Row[]>(() => {
    const byTime = new Map<number, Session[]>();
    for (const s of list.filter((x) => x.date === chosen)) {
      const k = parseTime(s.time);
      byTime.set(k, [...(byTime.get(k) || []), s]);
    }
    const out: Row[] = routine
      .filter((r) => !(r.ifNoSession && byTime.has(r.from)))
      .map(({ from, to, title, text }) => ({ kind: "fixed", from, to, title, text }));
    for (const [from, group] of byTime) {
      const to = from + Math.max(...group.map((s) => classOf(t, s.slug)?.duration || 60));
      out.push(group.length === 1 ? { kind: "one", from, to, s: group[0] } : { kind: "pick", from, to, list: group });
    }
    // By start time; at the same minute, fixed steps keep their order (wake up, then fresh up) and come first.
    const rank = (r: Row) => (r.kind === "fixed" ? 0 : 1);
    return out.map((r, i) => ({ r, i })).sort((a, b) => a.r.from - b.r.from || rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r);
  }, [list, chosen, t]);

  // The bar covers the whole morning, first minute to last.
  const start = Math.min(...rows.map((r) => r.from));
  const end = Math.max(...rows.map((r) => r.to ?? r.from));
  const span = Math.max(1, end - start);
  const spans = rows.filter((r) => r.to !== undefined) as (Row & { to: number })[];
  const ticks = [...new Set(rows.flatMap((r) => [r.from, r.to ?? r.from]))].sort((a, b) => a - b);
  const busy = !ready || !loaded;

  return (
    <div className="mo" aria-busy={busy}>
      <div className="mo__top">
        <div className="mo__days" role="tablist" aria-label="Choose a day">
          {days.map((d) => (
            <button key={d} type="button" role="tab" aria-selected={d === chosen} className={d === chosen ? "is-on" : ""} onClick={() => setDay(d)}>
              {relDay(d, now)}
            </button>
          ))}
        </div>
        <p className="mo__tz">All times are India time</p>
      </div>

      <div className="dawn" aria-hidden>
        <div className="dawn__sky">
          {spans.map((r) => (
            <span
              key={`${r.kind}-${r.from}`}
              className={`dawn__seg${r.kind === "fixed" ? "" : " is-live"}`}
              style={{ left: `${((r.from - start) / span) * 100}%`, width: `${((r.to - r.from) / span) * 100}%` }}
            >
              <b>{nameOf(r)}</b>
            </span>
          ))}
        </div>
        <div className="dawn__ticks">
          {ticks.map((m) => (
            <span key={m} style={{ left: `${((m - start) / span) * 100}%` }}>
              {t12(m)}
            </span>
          ))}
        </div>
      </div>

      <ol className="agenda">
        {rows.map((r) => {
          const time = (
            <p className="agenda__time">
              {t12(r.from)}
              {r.to !== undefined && ` to ${t12(r.to)}`}
            </p>
          );
          if (r.kind === "fixed")
            return (
              <li key={`f-${r.title}`} className="agenda__row is-fixed">
                {time}
                <div className="agenda__what">
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </li>
            );
          if (r.kind === "one") {
            const cls = classOf(t, r.s.slug);
            return (
              <li key={`o-${r.from}`} className="agenda__row">
                {time}
                <div className="agenda__what">
                  <h3>{getClass(r.s.slug) ? <a href={`/classes/${r.s.slug}/`}>{r.s.name}</a> : r.s.name}</h3>
                  <p>
                    {cls?.teacher ? `With ${cls.teacher}. ` : ""}Live on Google Meet, {cls?.duration || 60} minutes
                  </p>
                </div>
                <button className="btn btn--orb btn--sm agenda__book" type="button" onClick={() => onBook(r.s)}>
                  Book {r.s.name} <Orb />
                </button>
              </li>
            );
          }
          const sel = r.list.find((s) => s.slug === picked[r.from]) || r.list[0];
          return (
            <li key={`p-${r.from}`} className="agenda__row is-pick">
              {time}
              <div className="agenda__what">
                <h3>Choose one</h3>
                <p>Live on Google Meet, {classOf(t, sel.slug)?.duration || 60} minutes</p>
                <div className="choice" role="radiogroup" aria-label={`Sessions at ${clock(sel.time)}`}>
                  {r.list.map((s) => (
                    <button
                      key={s.slug}
                      type="button"
                      role="radio"
                      aria-checked={s.slug === sel.slug}
                      className={s.slug === sel.slug ? "is-on" : ""}
                      onClick={() => setPicked((p) => ({ ...p, [r.from]: s.slug }))}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                {getClass(sel.slug) && (
                  <p className="choice__about">
                    {getClass(sel.slug)!.summary} <a href={`/classes/${sel.slug}/`}>More about {sel.name}</a>
                  </p>
                )}
              </div>
              <button className="btn btn--orb btn--sm agenda__book" type="button" onClick={() => onBook(sel)}>
                Book {sel.name} <Orb />
              </button>
            </li>
          );
        })}
      </ol>
      {!busy && !days.length && <p className="mo__empty">Session times show here once the timetable is set.</p>}
      <BookModal open={!!booking} onClose={() => setBooking(null)} slug={booking?.slug || "yoga-meditation"} session={booking?.key} />
    </div>
  );
}
