"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { Trophy } from "lucide-react";
import { ease } from "./Motion";
import { Orb } from "./SButton";
import { useClubDay, challengeDay, LAUNCH } from "@/lib/launch";
import { Leaderboard } from "./Leaderboard";

/* The challenge starts on 1 January 2027, so there are no past winners yet. Add them here as months finish. */
const winners: { month: string; theme: string; name: string }[] = [];

function Count({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!inView || reduce) {
      setV(to);
      return;
    }
    const c = animate(0, to, { duration: 1.3, ease, onUpdate: (n) => setV(Math.round(n)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return (
    <dd ref={ref}>
      {v}
      {suffix}
    </dd>
  );
}

export function Challenge() {
  const reduce = useReducedMotion();
  // Counts follow the start date: day 1 is 1 January 2027.
  const club = useClubDay();
  const TODAY = challengeDay(club);
  // Facts about the challenge itself, not about the visitor (the site does not know who they are).
  const until = Math.max(1, Math.ceil((LAUNCH - Date.now()) / 86400000));
  const stats = TODAY
    ? [
        { label: "Challenge day", to: TODAY, suffix: " / 30" },
        { label: "Days left", to: 30 - TODAY, suffix: "" },
      ]
    : [
        { label: "Starts in", to: until, suffix: until === 1 ? " day" : " days" },
        { label: "Length", to: 30, suffix: " days" },
      ];
  // This month in India time; before the start, the first challenge month.
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(new Date(Math.max(Date.now(), LAUNCH)));
  const days = useRef<HTMLOListElement>(null);
  const daysIn = useInView(days, { once: true, margin: "-15% 0px" });

  return (
    <section className="section section--alt" id="challenge">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">The 30 day challenge</p>
        <h2 className="h2">
          Show up 30 days in a row.
          <br />
          <span className="muted">Top the board.</span>
        </h2>
        <div className="chal">
          <div className="chal__card">
            <div className="chal__head">
              <div>
                <p className="label">This month</p>
                <p className="chal__theme">{month} challenge</p>
              </div>
              <a className="btn btn--orb btn--sm" href="/classes/">
                Join the challenge <Orb />
              </a>
            </div>
            <ol ref={days} className={`dots${daysIn || reduce ? " is-in" : ""}`} aria-label={TODAY ? `Day ${TODAY} of 30` : "Starts 1 January"}>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                const state = d > TODAY ? "" : d === TODAY ? "today" : "past";
                return (
                  <li key={d} className={state} style={{ transitionDelay: `${d * 22}ms` }}>
                    {d}
                  </li>
                );
              })}
            </ol>
            <div className="chal__legend">
              <span>
                <i className="k k--past" />
                Days gone
              </span>
              <span>
                <i className="k k--today" />
                Today
              </span>
            </div>
            <dl className="chal__stats chal__stats--2">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <Count to={s.to} suffix={s.suffix} />
                </div>
              ))}
            </dl>
          </div>

          <div className="board">
            <Leaderboard />
            <p className="label">Past monthly winners</p>
            <ul className="winners">
              {winners.length ? (
                winners.map((w) => (
                  <li key={w.month}>
                    <Trophy size={15} strokeWidth={1.7} aria-hidden />
                    <b>{w.name}</b> {w.month}, {w.theme}
                  </li>
                ))
              ) : (
                <li>
                  <Trophy size={15} strokeWidth={1.7} aria-hidden />
                  The first winner is announced at the end of January 2027.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
