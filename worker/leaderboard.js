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
// Day 1 of the challenge. Attendance before this date (trial runs in December 2026) is kept in the
// database but never counted on the board.
const LAUNCH = "2027-01-01";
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
    if (date > today || date < LAUNCH) continue;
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

/* ---------------- Hand edits from the sheet ---------------- */

const num = (v, max = 100000) => {
  const n = parseInt(String(v == null ? "" : v).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? Math.min(n, max) : 0;
};
const ticked = (v) => v === true || /^(true|yes|y|x|1)$/i.test(String(v == null ? "" : v).trim());
const keyOf = (p) => (p.email ? p.email.toLowerCase() : "name:" + p.fullName.toLowerCase());
const byMonth = (a, b) => b.monthDays - a.monthDays || b.streak - a.streak || b.best - a.best || a.name.localeCompare(b.name);
const byAll = (a, b) => b.totalDays - a.totalDays || b.best - a.best || a.name.localeCompare(b.name);

/** One leaderboard tab row: Rank, Name, Email, Phone, City, Days this month, Days all time,
    Current streak, Best streak, Consistency, Classes joined, Favourite class, Manual. */
function fromSheet(r) {
  if (!Array.isArray(r)) return null;
  const fullName = String(r[1] == null ? "" : r[1]).replace(/^'/, "").trim().slice(0, 80);
  if (!fullName) return null;
  return {
    fullName,
    name: shortName(fullName),
    email: String(r[2] || "").replace(/^'/, "").trim().toLowerCase().slice(0, 120),
    phone: String(r[3] || "").replace(/^'/, "").slice(0, 30),
    city: String(r[4] || "").replace(/^'/, "").trim().slice(0, 60),
    monthDays: num(r[5], 31),
    totalDays: num(r[6]),
    streak: num(r[7]),
    best: num(r[8]),
    consistency: num(r[9], 100),
    classes: num(r[10]),
    favourite: String(r[11] || "").slice(0, 60),
    manual: ticked(r[12]),
  };
}

/** Automatic rows, with any hand-kept rows put in place of the same person. */
function merge(auto, manual, sort) {
  const keys = new Set(manual.map(keyOf));
  // A hand-kept row without an email stands for whoever has that name.
  const taken = (p) => keys.has(keyOf(p)) || keys.has("name:" + p.fullName.toLowerCase());
  return [...auto.filter((p) => !taken(p)), ...manual.map((p) => ({ ...p, manual: true }))].sort(sort);
}

async function readManual(env, month) {
  const r = await env.DB.prepare("SELECT value FROM meta WHERE key = 'leaderboard_manual'").first();
  const m = r && r.value ? JSON.parse(r.value) : {};
  // Hand-kept rows on the month board belong to that month only.
  return { month: m.monthKey === month && Array.isArray(m.month) ? m.month : [], all: Array.isArray(m.all) ? m.all : [] };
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
  const manual = await readManual(env, b.month);
  b.monthBoard = merge(b.monthBoard, manual.month, byMonth);
  b.allBoard = merge(b.allBoard, manual.all, byAll);

  const snapshot = {
    updatedAt: b.updatedAt,
    month: b.month,
    monthBoard: b.monthBoard.slice(0, TOP).map(publicRow),
    allBoard: b.allBoard.slice(0, TOP).map(publicRow),
  };
  await env.DB.prepare("INSERT INTO meta (key, value) VALUES ('leaderboard', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(snapshot)).run();

  const sheetRow = (p, i) => [i + 1, p.fullName, p.email, p.phone, p.city, p.monthDays, p.totalDays, p.streak, p.best, p.consistency + "%", p.classes, p.favourite, !!p.manual];
  await mirror(env, ctx, "leaderboard", {
    updated: new Date(now + 330 * 60000).toISOString().slice(0, 16).replace("T", " "),
    month: b.monthBoard.map(sheetRow),
    all: b.allBoard.map(sheetRow),
  });
  return snapshot;
}

/**
  POST /api/leaderboard/refresh: someone edited a leaderboard tab in the sheet. The site shows the
  tabs as typed straight away. Rows ticked "Manual" are remembered and kept at 9 pm; the rest
  are recalculated from attendance then.
*/
export async function refreshBoard(request, env, sameSecret) {
  const body = await request.json().catch(() => null);
  if (!body || !sameSecret(body.secret, env.FORM_SECRET)) return json({ ok: false, error: "not allowed" }, 403);
  if (!env.DB) return json({ ok: false, error: "no database" }, 500);
  const now = Date.now();
  const month = istDay(now).date.slice(0, 7);
  const rows = (list) => (Array.isArray(list) ? list.slice(0, 500).map(fromSheet).filter(Boolean) : []);
  const monthRows = rows(body.month).sort(byMonth);
  const allRows = rows(body.all).sort(byAll);
  const keep = { month: monthRows.filter((p) => p.manual), all: allRows.filter((p) => p.manual) };
  const snapshot = {
    updatedAt: now,
    month,
    monthBoard: monthRows.slice(0, TOP).map(publicRow),
    allBoard: allRows.slice(0, TOP).map(publicRow),
  };
  const put = "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value";
  await env.DB.prepare(put).bind("leaderboard_manual", JSON.stringify({ monthKey: month, month: keep.month, all: keep.all })).run();
  await env.DB.prepare(put).bind("leaderboard", JSON.stringify(snapshot)).run();
  return json({ ok: true, month: monthRows.length, all: allRows.length, kept: keep.month.length + keep.all.length });
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

/** GET /api/leaderboard: last night's board (empty until the first 9 pm with attendance). */
export async function leaderboardApi(env) {
  let snap = { updatedAt: 0, monthBoard: [], allBoard: [] };
  if (env.DB) {
    const r = await env.DB.prepare("SELECT value FROM meta WHERE key = 'leaderboard'").first();
    if (r && r.value) snap = JSON.parse(r.value);
  }
  return new Response(JSON.stringify(snap), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20", "X-Content-Type-Options": "nosniff" },
  });
}
