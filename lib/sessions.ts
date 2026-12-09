/*
  The class timetable, shared by the website and the Worker (worker/classes.js).
  Everything is India time (IST, UTC+5:30). The timetable itself comes from the
  "Classes", "Schedule" and "Cancellations" tabs of the Google Sheet; DEFAULT_TIMETABLE
  is used until the sheet answers. Plain TypeScript with no imports, so both sides can use it.
*/

export type ClassRow = { slug: string; name: string; status: "Active" | "Paused"; teacher: string; duration: number; summary?: string; image?: string };
export type SlotRow = { slug: string; days: string; time: string };
export type CancelRow = { date: string; slug: string; reason: string };
export type Timetable = { classes: ClassRow[]; slots: SlotRow[]; cancellations: CancelRow[] };

export type Session = {
  slug: string;
  name: string;
  /** "YYYY-MM-DD HH:MM" in IST: the session's identity. */
  key: string;
  date: string;
  time: string;
  start: number;
  end: number;
};

export const IST = 330 * 60000;
const DAY = 86400000;
export const REMIND_BEFORE = 30 * 60000;
export const JOIN_OPENS = 15 * 60000;
export const BOOK_AHEAD_DAYS = 7;

export const DEFAULT_TIMETABLE: Timetable = {
  classes: [
    { slug: "yoga", name: "Yoga", status: "Active", teacher: "", duration: 60 },
    { slug: "zumba", name: "Zumba", status: "Active", teacher: "", duration: 60 },
    { slug: "meditation", name: "Meditation", status: "Active", teacher: "", duration: 60 },
    { slug: "pilates", name: "Pilates", status: "Active", teacher: "", duration: 60 },
    { slug: "strength-hiit", name: "Strength & HIIT", status: "Active", teacher: "", duration: 60 },
  ],
  slots: [
    { slug: "yoga", days: "Mon to Sat", time: "05:30" },
    { slug: "zumba", days: "Tue, Thu, Sat", time: "07:15" },
    { slug: "meditation", days: "Daily", time: "06:00" },
    { slug: "meditation", days: "Daily", time: "21:30" },
    { slug: "pilates", days: "Mon, Wed, Fri", time: "07:15" },
    { slug: "strength-hiit", days: "Tue, Thu, Sat", time: "06:00" },
  ],
  cancellations: [],
};

const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DOW_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const slugify = (s: string) =>
  String(s || "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** "Daily", "Mon to Sat", "Mon-Fri", "Tue, Thu, Sat", "Weekends" -> set of weekday numbers (0 = Sunday). */
export function parseDays(text: string): Set<number> {
  const t = String(text || "").toLowerCase().trim();
  const out = new Set<number>();
  if (!t) return out;
  if (/daily|every ?day|all/.test(t)) return new Set([0, 1, 2, 3, 4, 5, 6]);
  if (/weekdays/.test(t)) [1, 2, 3, 4, 5].forEach((d) => out.add(d));
  if (/weekends?/.test(t)) [0, 6].forEach((d) => out.add(d));
  const idx = (w: string) => DOW.indexOf(w.slice(0, 3));
  for (const part of t.split(/[,;/&]|\band\b/)) {
    const m = part.trim().match(/^([a-z]{3})[a-z]*\s*(?:-|to|–)\s*([a-z]{3})[a-z]*$/);
    if (m && idx(m[1]) >= 0 && idx(m[2]) >= 0) {
      for (let d = idx(m[1]); ; d = (d + 1) % 7) {
        out.add(d);
        if (d === idx(m[2])) break;
      }
      continue;
    }
    const w = part.trim().match(/^([a-z]{3})/);
    if (w && idx(w[1]) >= 0) out.add(idx(w[1]));
  }
  return out;
}

/** "5:30 am", "05:30", "17:15", "9.30 pm" -> minutes after midnight, or -1. */
export function parseTime(text: string): number {
  const m = String(text || "").trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/);
  if (!m) return -1;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  if (m[3] === "pm" && h < 12) h += 12;
  if (m[3] === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return -1;
  return h * 60 + min;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const hhmm = (mins: number) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

/** Calendar date (YYYY-MM-DD) and weekday in India for a moment in time. */
export function istDay(ms: number) {
  const d = new Date(ms + IST);
  return { date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, dow: d.getUTCDay() };
}

/** Start of a session (date "YYYY-MM-DD", minutes after midnight IST) as a timestamp. */
export function istTime(date: string, mins: number) {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 0, mins) - IST;
}

export const sessionStart = (key: string) => {
  const [date, time] = key.split(" ");
  return istTime(date, parseTime(time));
};

export const classOf = (t: Timetable, slug: string) => t.classes.find((c) => c.slug === slug);

export function isCancelled(t: Timetable, slug: string, date: string) {
  return t.cancellations.some((c) => c.date === date && (c.slug === slug || c.slug === "all"));
}

/** Upcoming sessions (not yet ended) over the next `days` days, soonest first. */
export function upcoming(t: Timetable, now: number, opts: { slug?: string; days?: number } = {}): Session[] {
  const days = opts.days ?? BOOK_AHEAD_DAYS;
  const out: Session[] = [];
  for (const slot of t.slots) {
    if (opts.slug && slot.slug !== opts.slug) continue;
    const cls = classOf(t, slot.slug);
    if (!cls || cls.status !== "Active") continue;
    const mins = parseTime(slot.time);
    if (mins < 0) continue;
    const dows = parseDays(slot.days);
    for (let i = 0; i <= days; i++) {
      const day = istDay(now + i * DAY);
      if (!dows.has(day.dow) || isCancelled(t, slot.slug, day.date)) continue;
      const start = istTime(day.date, mins);
      const end = start + (cls.duration || 60) * 60000;
      if (end <= now) continue;
      out.push({ slug: slot.slug, name: cls.name, key: `${day.date} ${hhmm(mins)}`, date: day.date, time: hhmm(mins), start, end });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Is this exact session on the timetable (class active, slot exists, not cancelled)? */
export function findSession(t: Timetable, slug: string, key: string): Session | null {
  const start = sessionStart(key);
  if (!Number.isFinite(start)) return null;
  return upcoming(t, start, { slug, days: 0 }).find((s) => s.key === key) || null;
}

/* ---------- Words ---------- */

/** "5:30 am" */
export function clock(time: string) {
  const mins = parseTime(time);
  if (mins < 0) return time;
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`;
}

/** "Wednesday 9 Dec" */
export function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${DOW_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** "Today", "Tomorrow" or "Friday 11 Dec", relative to now in India. */
export function relDay(date: string, now: number) {
  if (date === istDay(now).date) return "Today";
  if (date === istDay(now + DAY).date) return "Tomorrow";
  return dayLabel(date);
}

/** "Live now", "Starts in 12 min", "Starts in 3 h 10 min" or "". */
export function startsIn(s: Session, now: number) {
  if (now >= s.start && now < s.end) return "Live now";
  const mins = Math.round((s.start - now) / 60000);
  if (mins <= 0) return "Starting now";
  if (mins < 60) return `Starts in ${mins} min`;
  if (mins < 12 * 60) return `Starts in ${Math.floor(mins / 60)} h ${mins % 60} min`;
  return "";
}

/** "Mon to Sat, 5:30 am" for a class's slots, for the class pages. */
export function slotsText(t: Timetable, slug: string) {
  const rows = t.slots.filter((s) => s.slug === slug && parseTime(s.time) >= 0);
  if (!rows.length) return "";
  const byDays = new Map<string, string[]>();
  for (const r of rows) byDays.set(r.days, [...(byDays.get(r.days) || []), clock(r.time)]);
  return [...byDays].map(([d, times]) => `${d}, ${times.join(" and ")}`).join("; ");
}
