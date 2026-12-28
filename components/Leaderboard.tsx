"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Flame, Trophy } from "lucide-react";
import { ease } from "./Motion";

/*
  The 30 day challenge leaderboard, from /api/leaderboard: rebuilt every night at 9 pm IST from
  class attendance (worker/leaderboard.js). Used on the home page and on /leaderboards.
*/
type Row = { name: string; city: string; streak: number; best: number; monthDays: number; totalDays: number; consistency: number };
type Board = { updatedAt: number; monthBoard: Row[]; allBoard: Row[] };

let shared: Promise<Board> | null = null;
function loadBoard() {
  shared ||= fetch("/api/leaderboard")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => j || { updatedAt: 0, monthBoard: [], allBoard: [] })
    .catch(() => ({ updatedAt: 0, monthBoard: [], allBoard: [] }));
  return shared;
}

const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .join("")
    .replace(".", "");

export function Leaderboard() {
  const [board, setBoard] = useState<"month" | "all">("month");
  const [data, setData] = useState<Board | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    let off = false;
    loadBoard().then((b) => !off && setData(b));
    return () => {
      off = true;
    };
  }, []);
  const rows = data ? (board === "month" ? data.monthBoard : data.allBoard) : [];
  const updated = data && data.updatedAt ? new Date(data.updatedAt + 330 * 60000) : null;

  return (
    <>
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
        The challenge starts on 1 January. The board fills in from the first classes and updates every night at 9 pm.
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
        Updated {updated.getUTCDate()} {updated.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })},{" "}
        {updated.getUTCHours() % 12 || 12}:{String(updated.getUTCMinutes()).padStart(2, "0")} {updated.getUTCHours() < 12 ? "am" : "pm"}. Worked out again every night at 9 pm.
      </p>
    )}
    </>
  );
}
