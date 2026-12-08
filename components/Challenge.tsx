"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { Crown, Flame, Trophy } from "lucide-react";
import { ease } from "./Motion";
import { Orb } from "./SButton";
import { useClubDay, challengeDay } from "@/lib/launch";

/* The real leaderboard from /api/leaderboard: rebuilt every night at 9 pm IST from class attendance (worker/leaderboard.js). */
type Row = { name: string; city: string; streak: number; best: number; monthDays: number; totalDays: number; consistency: number };
type Board = { updatedAt: number; monthBoard: Row[]; allBoard: Row[] };

function useBoard() {
  const [b, setB] = useState<Board | null>(null);
  useEffect(() => {
    let off = false;
    fetch("/api/leaderboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && setB(j || { updatedAt: 0, monthBoard: [], allBoard: [] }))
      .catch(() => !off && setB({ updatedAt: 0, monthBoard: [], allBoard: [] }));
    return () => {
      off = true;
    };
  }, []);
  return b;
}

/* The club launched on 6 December 2026, so there are no past winners yet. Add them here as months finish. */
const winners: { month: string; theme: string; name: string }[] = [];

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
  const [board, setBoard] = useState<"month" | "all">("month");
  const reduce = useReducedMotion();
  // Counts follow the launch date: day 1 is 6 December 2026.
  const club = useClubDay();
  const TODAY = challengeDay(club);
  const data = useBoard();
  const rows = data ? (board === "month" ? data.monthBoard : data.allBoard) : [];
  const updated = data && data.updatedAt ? new Date(data.updatedAt + 330 * 60000) : null;
  const stats = [
    { label: "Current streak", to: TODAY, suffix: "" },
    { label: "Best streak", to: TODAY, suffix: "" },
    { label: "Consistency", to: TODAY ? 100 : 0, suffix: "%" },
  ];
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
            <ol ref={days} className={`dots${daysIn || reduce ? " is-in" : ""}`} aria-label={TODAY ? `Day ${TODAY} of 30` : "Starts 6 December"}>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                const state = d > TODAY ? "" : d === TODAY ? "today" : "on";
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
            {data && !rows.length && (
              <p className="board__empty">
                <Trophy size={16} strokeWidth={1.7} aria-hidden />
                The board fills in from the first classes. It updates every night at 9 pm.
              </p>
            )}
            <ol className="board__list" aria-busy={!data}>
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
                      {r.city ? `${r.city}, ` : ""}
                      {board === "month"
                        ? `${r.monthDays} ${r.monthDays === 1 ? "day" : "days"} this month, ${r.consistency}% consistent`
                        : `${r.totalDays} ${r.totalDays === 1 ? "day" : "days"} in all, best streak ${r.best}`}
                    </small>
                  </span>
                  <b aria-label={`Current streak ${r.streak} days`}>
                    <Flame size={14} aria-hidden />
                    {r.streak}
                  </b>
                </motion.li>
              ))}
            </ol>
            {updated && (
              <p className="board__updated">
                Updated {updated.getUTCDate()} {updated.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}, 9 pm. Next update tonight at 9 pm.
              </p>
            )}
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
                  The first winner is announced in January 2027.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
