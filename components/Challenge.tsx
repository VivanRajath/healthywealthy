"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { Crown, Flame, Trophy } from "lucide-react";
import { ease } from "./Motion";
import { Orb } from "./SButton";

/* Placeholder leaderboard. Replace with real member data from the backend. */
const month = [
  { name: "Ananya R.", city: "Pune", streak: 14, consistency: 100, side: "Both" },
  { name: "Rohit M.", city: "Bengaluru", streak: 14, consistency: 100, side: "Health" },
  { name: "Fatima S.", city: "Hyderabad", streak: 13, consistency: 96, side: "Health" },
  { name: "Karan V.", city: "Delhi", streak: 12, consistency: 93, side: "Both" },
  { name: "Meera I.", city: "Chennai", streak: 12, consistency: 89, side: "Health" },
  { name: "Arjun P.", city: "Mumbai", streak: 11, consistency: 86, side: "Both" },
];

const allTime = [
  { name: "Rohit M.", city: "Bengaluru", streak: 212, consistency: 97, side: "Health" },
  { name: "Ananya R.", city: "Pune", streak: 188, consistency: 95, side: "Both" },
  { name: "Sanjay K.", city: "Jaipur", streak: 160, consistency: 92, side: "Health" },
  { name: "Fatima S.", city: "Hyderabad", streak: 141, consistency: 90, side: "Health" },
  { name: "Leela N.", city: "Kochi", streak: 133, consistency: 88, side: "Both" },
  { name: "Karan V.", city: "Delhi", streak: 120, consistency: 86, side: "Both" },
];

const winners = [
  { month: "November", theme: "Mobility month", name: "Leela N." },
  { month: "October", theme: "Breath and focus", name: "Sanjay K." },
  { month: "September", theme: "Strength month", name: "Rohit M." },
];

/* Days 1 to 30 of the current challenge. Today is day 14, two days missed. */
const TODAY = 14;
const MISSED = new Set([5, 9]);

const stats = [
  { label: "Current streak", to: 12, suffix: "" },
  { label: "Best streak", to: 21, suffix: "" },
  { label: "Consistency", to: 86, suffix: "%" },
];

const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .join("")
    .replace(".", "");

function Count({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!inView || reduce) return;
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
  const [board, setBoard] = useState<"month" | "all">("month");
  const reduce = useReducedMotion();
  const rows = board === "month" ? month : allTime;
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
                <p className="label">December theme</p>
                <p className="chal__theme">Core and posture</p>
              </div>
              <a className="btn btn--orb btn--sm" href="#join">
                Join the challenge <Orb />
              </a>
            </div>
            <ol ref={days} className={`dots${daysIn || reduce ? " is-in" : ""}`} aria-label={`Day ${TODAY} of 30, ${MISSED.size} days missed`}>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                const state = d > TODAY ? "" : d === TODAY ? "today" : MISSED.has(d) ? "off" : "on";
                return (
                  <li key={d} className={state} style={{ transitionDelay: `${d * 22}ms` }}>
                    {d}
                  </li>
                );
              })}
            </ol>
            <div className="chal__legend">
              <span>
                <i className="k k--on" />
                Attended
              </span>
              <span>
                <i className="k k--off" />
                Missed
              </span>
              <span>
                <i className="k k--today" />
                Today
              </span>
            </div>
            <dl className="chal__stats">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <Count to={s.to} suffix={s.suffix} />
                </div>
              ))}
            </dl>
          </div>

          <div className="board">
            <div className="board__bar">
              <p className="label">Leaderboard</p>
              <div className="filters filters--sm" role="tablist" aria-label="Leaderboard period">
                <button role="tab" aria-selected={board === "month"} className={`seg${board === "month" ? " is-on" : ""}`} onClick={() => setBoard("month")}>
                  This month
                </button>
                <button role="tab" aria-selected={board === "all"} className={`seg${board === "all" ? " is-on" : ""}`} onClick={() => setBoard("all")}>
                  All time
                </button>
              </div>
            </div>
            <ol className="board__list">
              {rows.map((r, i) => (
                <motion.li
                  key={board + r.name}
                  initial={reduce ? false : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.05, ease }}
                >
                  <span className="board__rank">{i === 0 ? <Crown size={15} strokeWidth={1.8} aria-label="First" /> : i + 1}</span>
                  <span className="av" aria-hidden>
                    {initials(r.name)}
                  </span>
                  <span className="who">
                    {r.name}
                    <small>
                      {r.city}, {r.side}, {r.consistency}% consistent
                    </small>
                  </span>
                  <b>
                    <Flame size={14} aria-hidden />
                    {r.streak}
                  </b>
                </motion.li>
              ))}
            </ol>
            <p className="label">Past monthly winners</p>
            <ul className="winners">
              {winners.map((w) => (
                <li key={w.month}>
                  <Trophy size={15} strokeWidth={1.7} aria-hidden />
                  <b>{w.name}</b> {w.month}, {w.theme}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
