"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTimetable } from "@/lib/useTimetable";
import { classOf, clock, hhmm, relDay, upcoming, parseTime, type Session } from "@/lib/sessions";
import { routine } from "@/lib/routine";
import { getClass } from "@/lib/classes";
import { photoFor } from "./NextUp";
import { BookModal } from "./BookModal";

/*
  The morning timetable on the Health section, and the way to book from it.
  Fixed parts (wake up, fresh up, trading awareness) come from lib/routine.ts; every bookable
  session comes from the Google Sheet for the chosen day. Sessions that share a start time are shown
  side by side as a choice ("pick one"), so the 6:15 options follow whatever the sheet says.
*/

type Row =
  | { kind: "fixed"; from: number; to?: number; title: string; text: string }
  | { kind: "one"; from: number; to: number; s: Session }
  | { kind: "pick"; from: number; to: number; list: Session[] };

const t12 = (mins: number) => clock(hhmm(mins)).replace(/ (am|pm)$/, "");

export function Morning() {
  const { t, now, loaded } = useTimetable();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [day, setDay] = useState<string | null>(null);
  const [booking, setBooking] = useState<{ slug: string; key: string } | null>(null);
  const onBook = useCallback((s: Session) => setBooking({ slug: s.slug, key: s.key }), []);

  const list = useMemo(() => (ready && loaded ? upcoming(t, now, { days: 7 }) : []), [ready, loaded, t, now]);
  const days = useMemo(() => [...new Set(list.map((s) => s.date))], [list]);
  const chosen = day && days.includes(day) ? day : days[0];

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = routine.map((r) => ({ kind: "fixed", ...r }));
    const byTime = new Map<number, Session[]>();
    for (const s of list.filter((x) => x.date === chosen)) {
      const k = parseTime(s.time);
      byTime.set(k, [...(byTime.get(k) || []), s]);
    }
    for (const [from, group] of byTime) {
      const to = from + Math.max(...group.map((s) => classOf(t, s.slug)?.duration || 60));
      out.push(group.length === 1 ? { kind: "one", from, to, s: group[0] } : { kind: "pick", from, to, list: group });
    }
    // By start time; at the same minute, fixed steps keep their order (wake up, then fresh up) and come first.
    const rank = (r: Row) => (r.kind === "fixed" ? 0 : 1);
    return out.map((r, i) => ({ r, i })).sort((a, b) => a.r.from - b.r.from || rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r);
  }, [list, chosen, t]);

  const busy = !ready || !loaded;

  return (
    <div className="morning" aria-busy={busy}>
      <div className="morning__days" role="tablist" aria-label="Choose a day">
        {days.map((d) => (
          <button key={d} type="button" role="tab" aria-selected={d === chosen} className={d === chosen ? "is-on" : ""} onClick={() => setDay(d)}>
            {relDay(d, now)}
          </button>
        ))}
        <span className="morning__tz">India time</span>
      </div>

      <ol className="morning__list">
        {rows.map((r) => (
          <li key={`${r.kind}-${r.from}-${r.kind === "fixed" ? r.title : ""}`} className={`mrow mrow--${r.kind}`}>
            <p className="mrow__time">
              {t12(r.from)}
              {r.to !== undefined && <span>{` to ${t12(r.to)}`}</span>}
              <small>am</small>
            </p>
            <span className="mrow__dot" aria-hidden />
            <div className="mrow__body">
              {r.kind === "fixed" && (
                <>
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </>
              )}
              {r.kind === "one" && <One s={r.s} onBook={onBook} />}
              {r.kind === "pick" && (
                <>
                  <h3>
                    Pick one <span>Book the session you want</span>
                  </h3>
                  <ul className="mpick">
                    {r.list.map((s) => (
                      <li key={s.slug}>
                        <button type="button" onClick={() => onBook(s)} aria-label={`Book ${s.name}, ${clock(s.time)}`}>
                          <img src={photoFor(s.slug, classOf(t, s.slug)?.image).replace("w=1400", "w=700")} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                          <span className="mpick__name">{s.name}</span>
                          <span className="mpick__go">Book</span>
                        </button>
                        {getClass(s.slug) && (
                          <a className="mpick__more" href={`/classes/${s.slug}/`}>
                            About {s.name}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!busy && !days.length && <p className="morning__empty">Session times show here once the timetable is set.</p>}
      <BookModal open={!!booking} onClose={() => setBooking(null)} slug={booking?.slug || "yoga"} session={booking?.key} />
    </div>
  );
}

function One({ s, onBook }: { s: Session; onBook: (s: Session) => void }) {
  const { t } = useTimetable();
  const cls = classOf(t, s.slug);
  return (
    <div className="mone">
      <img className="mone__img" src={photoFor(s.slug, cls?.image).replace("w=1400", "w=400")} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      <div>
        <h3>{getClass(s.slug) ? <a href={`/classes/${s.slug}/`}>{s.name}</a> : s.name}</h3>
        <p>
          {cls?.teacher ? `With ${cls.teacher}, ` : ""}Live on Google Meet, {cls?.duration || 60} min
        </p>
      </div>
      <button className="btn btn--sm mone__book" type="button" onClick={() => onBook(s)}>
        Book
      </button>
    </div>
  );
}
