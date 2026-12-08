/*
  The 30 day challenge leaderboard.

  Built once a night at 21:00 IST (cron in wrangler.jsonc) from the attendance table (everyone who
  opened a join link), saved in D1, and served as-is by /api/leaderboard until the next night, so
  the board only ever changes at 9 pm. A copy goes to the class sheet's leaderboard tabs.

  A "day" is an India date with at least one class joined. This month: ranked by days this month,
  then current streak. All time: by total days, then best streak. The website only gets first
  name, last initial and city.
*/
import { istDay } from "../lib/sessions.ts";

const DAY = 86400000;
const LAUNCH = "2026-12-06"; // Day 1 of the club
const TOP = 10;

const dayNo = (date) => Math.round(Date.parse(date + "T00:00:00Z") / DAY);
const shortName = (n) => {
  const parts = String(n || "").replace(/^'/, "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Member";
  const first = parts[0][0].toUpperCase() + parts[0].slice(1);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
};

/** Longest run of consecutive days, and the run that ends today or yesterday. */
function streaks(days, today) {
  const ns = [...new Set(days.map(dayNo))].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const n of ns) {
    run = prev !== null && n === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = n;
  }
  const t = dayNo(today);
  const current = prev !== null && t - prev <= 1 ? run : 0;
  return { best, current };
}

export function buildBoard(rows, places, now) {
  const today = istDay(now).date;
  const month = today.slice(0, 7);
  const monthStart = month + "-01" > LAUNCH ? month + "-01" : LAUNCH;
  const daysSoFar = Math.max(1, dayNo(today) - dayNo(monthStart) + 1);

  const people = new Map();
  for (const r of rows) {
    const date = String(r.session).slice(0, 10);
    if (date > today) continue;
    const p = people.get(r.email) || { email: r.email, name: r.name, phone: r.phone, days: new Set(), classes: 0, byClass: {} };
    if (r.name) p.name = r.name;
    if (r.phone) p.phone = r.phone;
    p.days.add(date);
    p.classes += 1;
    p.byClass[r.class_name] = (p.byClass[r.class_name] || 0) + 1;
    people.set(r.email, p);
  }

  const all = [...people.values()].map((p) => {
    const days = [...p.days];
    const inMonth = days.filter((d) => d.startsWith(month));
    const s = streaks(days, today);
    const fav = Object.entries(p.byClass).sort((a, b) => b[1] - a[1])[0];
    return {
      email: p.email,
      fullName: String(p.name || "").replace(/^'/, ""),
      phone: p.phone || "",
      name: shortName(p.name),
      city: String(places[p.email] || "").replace(/^'/, ""),
      monthDays: inMonth.length,
      totalDays: days.length,
      classes: p.classes,
      favourite: fav ? fav[0] : "",
      streak: s.current,
      best: s.best,
      consistency: Math.min(100, Math.round((inMonth.length / daysSoFar) * 100)),
    };
  });

  const monthBoard = all
    .filter((p) => p.monthDays > 0)
    .sort((a, b) => b.monthDays - a.monthDays || b.streak - a.streak || b.best - a.best || a.name.localeCompare(b.name));
  const allBoard = [...all].sort((a, b) => b.totalDays - a.totalDays || b.best - a.best || a.name.localeCompare(b.name));
  return { updatedAt: now, today, month, monthBoard, allBoard };
}

const publicRow = (p) => ({ name: p.name, city: p.city, streak: p.streak, best: p.best, monthDays: p.monthDays, totalDays: p.totalDays, consistency: p.consistency });

/** 21:00 IST: rebuild the board, store it, and copy it to the sheet. */
export async function rebuildBoard(env, ctx, mirror) {
  if (!env.DB) return null;
  const now = Date.now();
  const att = await env.DB.prepare("SELECT email, name, phone, class_name, session FROM attendance").all();
  // City: the most recent place each person gave when booking or subscribing.
  const placeRows = await env.DB.prepare(
    "SELECT email, place FROM subscribers WHERE place != '' UNION ALL SELECT email, place FROM class_subs WHERE place != '' UNION ALL SELECT email, place FROM bookings WHERE place != ''"
  ).all();
  const places = {};
  for (const r of placeRows.results || []) places[r.email] = r.place;
  const b = buildBoard(att.results || [], places, now);

  const snapshot = {
    updatedAt: b.updatedAt,
    month: b.month,
    monthBoard: b.monthBoard.slice(0, TOP).map(publicRow),
    allBoard: b.allBoard.slice(0, TOP).map(publicRow),
  };
  await env.DB.prepare("INSERT INTO meta (key, value) VALUES ('leaderboard', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(snapshot)).run();

  const sheetRow = (p, i) => [i + 1, p.fullName, p.email, p.phone, p.city, p.monthDays, p.totalDays, p.streak, p.best, p.consistency + "%", p.classes, p.favourite];
  await mirror(env, ctx, "leaderboard", {
    updated: new Date(now + 330 * 60000).toISOString().slice(0, 16).replace("T", " "),
    month: b.monthBoard.map(sheetRow),
    all: b.allBoard.map(sheetRow),
  });
  return snapshot;
}

/** GET /api/leaderboard: last night's board (empty until the first 9 pm with attendance). */
export async function leaderboardApi(env) {
  let snap = { updatedAt: 0, monthBoard: [], allBoard: [] };
  if (env.DB) {
    const r = await env.DB.prepare("SELECT value FROM meta WHERE key = 'leaderboard'").first();
    if (r && r.value) snap = JSON.parse(r.value);
  }
  return new Response(JSON.stringify(snap), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
