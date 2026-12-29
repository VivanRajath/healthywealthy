/*
  Class bookings, join links, reminders and the 5:00 am morning email.

  - The timetable (classes, times, Meet links, pauses, cancellations) is edited by the admin in
    the Google Sheet and read through the Apps Script (google/forms.gs), cached for 2 minutes.
    Meet links never leave the Worker: emails carry /join/<token> links that redirect to the
    current Meet link, only from 15 minutes before a class until it ends.
  - Bookings, daily-update subscribers and the email log live in D1 (binding DB, schema in
    worker/schema.sql), so reminders are fast and reliable. Every new row and status change is
    also copied to the sheet for the team to see.
  - Emails go through Brevo (secret BREVO_KEY). Without the key, emails are only logged
    ("test, not sent"), so everything can be tried safely.
  - The cron (wrangler.jsonc) runs every 5 minutes for reminders, cancellations and, from 5:00 IST,
    the morning email (a quote and that day's join links) to daily subscribers. The 21:00 IST run
    rebuilds the leaderboard and tidies counters; it no longer sends email.
*/
import {
  DEFAULT_TIMETABLE,
  JOIN_OPENS,
  REMIND_BEFORE,
  classOf,
  clock,
  dayLabel,
  findSession,
  istDay,
  relDay,
  slugify,
  upcoming,
} from "../lib/sessions.ts";
import { STARTER_QUOTES, quoteFor } from "../lib/quotes.ts";

const SITE = "https://healthywealthy.club";
const FROM = { name: "1% Daily Healthy Wealthy", email: "contact@healthywealthy.club" };
const WHATSAPP = "https://wa.me/919513012911";
const DAILY_EMAIL_CAP = 290; // Brevo's free plan sends about 300 a day; keep a margin.
const PUBLIC_EMAIL_CAP = 200; // Booking emails stop here, so a flood of bookings can't use up the reminders' share.
const RUN_EMAILS = 25; // Emails per cron run: a Worker run may only make about 50 outside calls. The rest go 5 minutes later.
const PER_EMAIL_DAILY_BOOKINGS = 10;
const DAY = 86400000;

/* ---------------- Small helpers ---------------- */

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'", ...extra },
  });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const token = () => {
  const b = new Uint8Array(18);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const clean = (v, max = 80) => {
  let t = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
};
const mobile = (v) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};
const emailOk = (v) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v);

/* Names and places go into our emails, so a web address there would let someone send their link from our address. */
export const hasLink = (v) => /[<>@\\]|:\/\/|www\.|\.(com|net|org|in|co|io|me|app|dev|xyz|club|info|online|site|shop|top|link|live|ru|cc|ly|gl)\b/i.test(String(v || ""));

/** Adds one to a daily counter and says whether it is still within the limit. Lets people through if the database fails. */
export async function withinDaily(env, key, max) {
  if (!env.DB) return true;
  try {
    const r = await env.DB.prepare(
      "INSERT INTO meta (key, value) VALUES (?, '1') ON CONFLICT (key) DO UPDATE SET value = CAST(value AS INTEGER) + 1 RETURNING value"
    ).bind(`lim:${istDay(Date.now()).date}:${key}`).first();
    return !r || Number(r.value) <= max;
  } catch (e) {
    console.log("daily limit check failed", String(e));
    return true;
  }
}

/** "11:00 am" for a moment in time, in India. */
const istClock = (ms) => clock(new Date(ms + 330 * 60000).toISOString().slice(11, 16));

const istStamp = (ms = Date.now()) => new Date(ms + 330 * 60000).toISOString().slice(0, 19).replace("T", " ");

/* ---------------- The sheet (Apps Script) ---------------- */

async function callSheet(env, type, data) {
  if (!env.SHEETS_URL || !env.FORM_SECRET) throw new Error("sheet not connected");
  const r = await fetch(env.SHEETS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.FORM_SECRET, type, data }),
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  const out = await r.json().catch(() => null);
  if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || "script error " + r.status);
  return out;
}

/* Copies to the sheet never hold up the visitor or the cron. */
export const mirror = (env, ctx, type, data) => {
  const p = callSheet(env, type, data).catch((e) => console.log("sheet mirror failed", type, String(e)));
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
  return p;
};

/* ---------------- Timetable ---------------- */

const TT_KEY = "https://timetable.internal/v1";
const TT_STALE = "https://timetable.internal/stale";
const TT_FOR = 20;

/* A class photo link from the sheet: https only. A Google Drive share link is turned into a direct image link. */
function imageUrl(v) {
  const s = String(v || "").trim();
  const drive = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  if (drive) return `https://lh3.googleusercontent.com/d/${drive[1]}=w1600`;
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s.slice(0, 500) : "";
}

function normalise(raw) {
  const classes = (raw.classes || [])
    .map((c) => ({
      slug: slugify(c.id || c.name),
      name: String(c.name || c.id || "").trim(),
      status: /^pause|^stop|^off/i.test(String(c.status || "")) ? "Paused" : "Active",
      teacher: String(c.teacher || "").trim(),
      duration: Math.min(240, Math.max(10, Number(c.duration) || 60)),
      meet: String(c.meet || "").trim(),
      summary: String(c.summary || "").replace(/\s+/g, " ").trim().slice(0, 400),
      image: imageUrl(c.image),
    }))
    .filter((c) => c.slug && c.name);
  const slots = (raw.slots || []).map((s) => ({ slug: slugify(s.id), days: String(s.days || ""), time: String(s.time || "") })).filter((s) => s.slug);
  const cancellations = (raw.cancellations || [])
    .map((c) => ({ date: String(c.date || "").slice(0, 10), slug: /^all$/i.test(String(c.id || "").trim()) ? "all" : slugify(c.id), reason: String(c.reason || "").trim() }))
    .filter((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.date));
  const quotes = (raw.quotes || [])
    .map((q) => ({ text: String((q && q.text) || "").replace(/\s+/g, " ").trim().slice(0, 400), by: String((q && q.by) || "").replace(/\s+/g, " ").trim().slice(0, 80) }))
    .filter((q) => q.text);
  return { classes, slots, cancellations, quotes, source: "sheet" };
}

/*
  Where the timetable lives, fastest first: this data centre's cache (20 seconds), then the copy
  in D1 (one copy for every data centre), then the sheet itself. The D1 copy is replaced by the
  5-minute cron and straight away whenever someone edits the sheet (refreshTimetable below).
*/
async function storeTimetable(env, ctx, t) {
  const body = JSON.stringify(t);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const jobs = [];
  if (cache) {
    jobs.push(cache.put(TT_KEY, new Response(body, { headers: { "Cache-Control": `max-age=${TT_FOR}` } })));
    jobs.push(cache.put(TT_STALE, new Response(body, { headers: { "Cache-Control": "max-age=604800" } })));
  }
  if (env.DB) jobs.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('timetable', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(body).run());
  const all = Promise.all(jobs).catch((e) => console.log("timetable store failed", String(e)));
  if (ctx && ctx.waitUntil) ctx.waitUntil(all);
  else await all;
}

async function savedTimetable(env) {
  if (!env.DB) return null;
  try {
    const r = await env.DB.prepare("SELECT value FROM meta WHERE key = 'timetable'").first();
    return r && r.value ? JSON.parse(r.value) : null;
  } catch (e) {
    return null;
  }
}

/** The full timetable including Meet links (server side only). fresh = read the sheet now. */
export async function timetable(env, ctx, fresh = false) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (!fresh) {
    const hit = cache && (await cache.match(TT_KEY));
    if (hit) return hit.json();
    const saved = await savedTimetable(env);
    if (saved && saved.classes && saved.classes.length) {
      if (cache) {
        const put = cache.put(TT_KEY, new Response(JSON.stringify(saved), { headers: { "Cache-Control": `max-age=${TT_FOR}` } }));
        if (ctx && ctx.waitUntil) ctx.waitUntil(put);
      }
      return saved;
    }
  }
  try {
    const out = await callSheet(env, "timetable", {});
    const t = normalise(out);
    if (!t.classes.length) throw new Error("empty timetable");
    await storeTimetable(env, ctx, t);
    return t;
  } catch (e) {
    console.log("timetable from sheet failed", String(e));
    const saved = await savedTimetable(env);
    if (saved && saved.classes && saved.classes.length) return saved;
    const old = cache && (await cache.match(TT_STALE));
    if (old) return old.json();
    return { ...DEFAULT_TIMETABLE, classes: DEFAULT_TIMETABLE.classes.map((c) => ({ ...c, meet: "" })), source: "default" };
  }
}

/* Equal-time string compare, so the secret cannot be guessed a character at a time. */
export function sameSecret(a, b) {
  a = String(a || "");
  b = String(b || "");
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
  POST /api/timetable/refresh: the sheet sends its timetable here the moment someone edits the
  Classes, Schedule or Cancellations tab, so the website shows the change within seconds.
*/
export async function refreshTimetable(request, env, ctx) {
  const body = await request.json().catch(() => null);
  if (!body || !sameSecret(body.secret, env.FORM_SECRET)) return json({ ok: false, error: "not allowed" }, 403);
  const t = normalise(body.timetable || {});
  if (!t.classes.length) return json({ ok: false, error: "empty timetable" }, 400);
  await storeTimetable(env, null, t);
  return json({ ok: true, classes: t.classes.length, slots: t.slots.length });
}

/** What the website may see: no Meet links. */
export async function publicTimetable(env, ctx) {
  const t = await timetable(env, ctx);
  return json(
    {
      classes: t.classes.map(({ meet, ...c }) => c),
      slots: t.slots,
      cancellations: t.cancellations.map(({ date, slug }) => ({ date, slug, reason: "" })),
      source: t.source,
      now: Date.now(),
    },
    200,
    { "Cache-Control": "public, max-age=10" }
  );
}

/* ---------------- Email ---------------- */

async function sentToday(env) {
  const since = istDay(Date.now()).date;
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_log WHERE result = 'sent' AND at >= ?").bind(since).first();
  return (r && r.n) || 0;
}

/*
  One cron run. Sends at most RUN_EMAILS emails, and saves the log and the "already sent" marks
  together at the end, so a long list stays within what one Worker run may do.
*/
async function startRun(env) {
  return { sentToday: await sentToday(env), left: RUN_EMAILS, full: false, logs: [], marks: [], reminded: [], cancelled: [] };
}
const runOver = (run) => run.full || run.left <= 0;

async function endRun(env, ctx, run) {
  const save = async (sql, list) => {
    if (!list.length) return;
    const go = () => env.DB.prepare(sql).bind(JSON.stringify(list)).run();
    // These marks stop an email going out twice, so try again before giving up.
    await go().catch(go).catch((e) => console.log("saving the run failed", String(e)));
  };
  await save("INSERT OR IGNORE INTO class_sub_sent (token, session) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)", run.marks);
  await save("UPDATE bookings SET status = 'Reminded' WHERE status = 'Booked' AND token IN (SELECT value FROM json_each(?))", run.reminded);
  await save("UPDATE bookings SET status = 'Cancelled' WHERE token IN (SELECT value FROM json_each(?))", run.cancelled);
  await save(
    "INSERT INTO email_log (at, to_email, type, ref, result, detail) SELECT json_extract(value, '$.at'), json_extract(value, '$.to'), json_extract(value, '$.type'), json_extract(value, '$.ref'), json_extract(value, '$.result'), json_extract(value, '$.detail') FROM json_each(?)",
    run.logs
  );
  if (run.logs.length) await mirror(env, ctx, "emaillog", run.logs.map((l) => ({ ...l, result: l.result === "test" ? "test (not sent)" : l.result })));
}

/**
  Sends (or, without BREVO_KEY, only logs) one email. Returns "sent", "test", "failed" (it will
  never work, such as a bad address) or "retry" (a passing problem: try again later).
*/
async function sendEmail(env, ctx, { to, name, subject, html, text, type, ref, unsub }, run) {
  let result = "test";
  let detail = "";
  let retry = false;
  if (run) run.left -= 1;
  if (env.BREVO_KEY) {
    if ((run ? run.sentToday : await sentToday(env)) >= (run ? DAILY_EMAIL_CAP : PUBLIC_EMAIL_CAP)) {
      if (run) {
        run.full = true;
        return "retry";
      }
      result = "failed";
      retry = true;
      detail = "daily email limit reached";
    } else {
      const headers = {};
      if (unsub) {
        headers["List-Unsubscribe"] = `<${unsub}>`;
        headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
      }
      try {
        const r = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": env.BREVO_KEY, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ sender: FROM, replyTo: FROM, to: [{ email: to, name: name || undefined }], subject, htmlContent: html, textContent: text, headers }),
          signal: AbortSignal.timeout(15000),
        });
        if (r.ok) result = "sent";
        else {
          result = "failed";
          retry = r.status !== 400;
          detail = `Brevo ${r.status}: ${(await r.text()).slice(0, 160)}`;
        }
      } catch (e) {
        result = "failed";
        retry = true;
        detail = String(e).slice(0, 160);
      }
    }
  }
  const at = istStamp();
  if (result === "failed") console.log("email failed", type, detail);
  if (run) {
    if (result === "sent") run.sentToday += 1;
    run.logs.push({ at, to, type, ref: ref || "", result, detail });
    return retry ? "retry" : result;
  }
  await env.DB.prepare("INSERT INTO email_log (at, to_email, type, ref, result, detail) VALUES (?, ?, ?, ?, ?, ?)").bind(at, to, type, ref || "", result, detail).run();
  mirror(env, ctx, "emaillog", { at, to, type, ref: ref || "", result: result === "test" ? "test (not sent)" : result, detail });
  return retry ? "retry" : result;
}

function layout({ heading, intro, rows = [], button, note, unsub }) {
  const rowHtml = rows
    .filter((r) => r[1])
    .map(
      (r) =>
        `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:120px;vertical-align:top;">${esc(r[0])}</td><td style="padding:8px 0;color:#021b45;font-size:14px;font-weight:600;">${r[2] ? r[1] : esc(r[1])}</td></tr>`
    )
    .join("");
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f4f2ec;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ec;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Segoe UI,Helvetica,Arial,sans-serif;">
<tr><td><a href="${SITE}"><img src="${SITE}/brand/email-banner.png" width="600" alt="1% Daily Healthy Wealthy: 1% better, every day." style="display:block;width:100%;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:30px 32px 8px;">
<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:28px;line-height:1.2;color:#021b45;">${heading}</h1>
<p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#374151;">${intro}</p>
${rowHtml ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px dashed #d1d5db;border-bottom:1px dashed #d1d5db;margin:0 0 20px;">${rowHtml}</table>` : ""}
${button ? `<p style="margin:0 0 20px;"><a href="${button.href}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#047409;color:#ffffff;font-weight:600;font-size:16px;text-decoration:none;">${esc(button.label)}</a></p>` : ""}
${note ? `<p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#6b7280;">${note}</p>` : ""}
</td></tr>
<tr><td style="padding:22px 32px 28px;font-size:12px;line-height:1.6;color:#6b7280;">
1% Daily Healthy Wealthy &middot; <a href="${WHATSAPP}" style="color:#047409;">WhatsApp +91 95130 12911</a> &middot; <a href="mailto:${FROM.email}" style="color:#047409;">${FROM.email}</a><br>
Classes run in India time (IST).${unsub ? ` <a href="${unsub}" style="color:#6b7280;">Stop these emails</a>` : ""}
</td></tr></table></td></tr></table></body></html>`;
}

const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
/** "starts in 30 minutes", or the true number when a reminder goes out late. */
const startsText = (s, now) => {
  const m = Math.round((s.start - now) / 60000);
  return m <= 0 ? "is live now" : `starts in ${m >= 25 ? 30 : m} minute${m === 1 ? "" : "s"}`;
};
const startsSubject = (cls, s, now) => {
  const t = startsText(s, now);
  return now >= s.start ? `${cls.name} ${t}` : `${t[0].toUpperCase()}${t.slice(1)}: ${cls.name} at ${clock(s.time)}`;
};
const when = (s, now) => `${relDay(s.date, now)}, ${clock(s.time)}`;
const joinUrl = (tok) => `${SITE}/join/${tok}`;
const unsubUrl = (tok) => `${SITE}/unsubscribe/${tok}`;

function bookingEmail(kind, b, s, cls, now, extra = {}) {
  const first = String(b.name || "").split(" ")[0] || "there";
  const rows = [
    ["Class", cls ? cls.name : b.class_name],
    ["When", s ? `${dayLabel(s.date)}, ${clock(s.time)} IST` : b.session],
    ["Teacher", cls && cls.teacher],
    ["Length", cls && `${cls.duration} min, live on Google Meet`],
  ];
  const unsub = unsubUrl(b.token);
  const every = extra.every ? ` From now on we will also email you the link 30 minutes before every ${esc(cls ? cls.name : b.class_name)} class.` : "";
  if (kind === "link") {
    const live = now >= s.start;
    return {
      subject: live ? `${cls.name} is live now: your join link` : `${cls.name} starts at ${clock(s.time)}: your join link`,
      heading: live ? `${esc(cls.name)} is live. Join now, ${esc(first)}.` : `Here is your link, ${esc(first)}.`,
      intro: live ? "The class has started. Tap below to join on Google Meet." : `${esc(cls.name)} starts at <b>${clock(s.time)}</b>. Tap below to join on Google Meet.`,
      rows,
      button: { label: `Join ${cls.name}`, href: joinUrl(b.token) },
      note: "The link opens 15 minutes before the class and works until it ends." + every,
      unsub,
    };
  }
  if (kind === "confirm") {
    const r = istClock(s.start - REMIND_BEFORE);
    return {
      subject: `You're booked: ${cls.name}, ${when(s, now)}`,
      heading: `You're booked, ${esc(first)}.`,
      intro: `We will email your join link at <b>${r}</b>, 30 minutes before the class.${every}`,
      rows,
      note: "Not in your inbox when it's time? Check your Spam or Promotions folder.",
      unsub,
    };
  }
  if (kind === "reminder") {
    return {
      subject: startsSubject(cls, s, now),
      heading: `${esc(cls.name)} ${startsText(s, now)}.`,
      intro: `See you at <b>${clock(s.time)}</b>, ${esc(first)}. Keep some water nearby and join a few minutes early.`,
      rows,
      button: { label: `Join ${cls.name}`, href: joinUrl(b.token) },
      note: "The link opens 15 minutes before the class and works until it ends.",
      unsub,
    };
  }
  // cancelled
  const next = extra.next;
  return {
    subject: `Cancelled: ${b.class_name}, ${dayLabel(b.session.slice(0, 10))} at ${clock(b.session.slice(11))}`,
    heading: `This class won't run, ${esc(first)}.`,
    intro:
      `${esc(b.class_name)} on <b>${dayLabel(b.session.slice(0, 10))} at ${clock(b.session.slice(11))}</b> ${extra.paused ? "is paused for now" : "has been cancelled"}.` +
      (extra.reason ? ` ${esc(extra.reason)}.` : "") +
      (next ? ` The next one is <b>${when(next, now)}</b>.` : " Sorry for the change."),
    rows: [],
    button: { label: next ? "Book the next class" : "See all classes", href: next ? `${SITE}/classes/${next.slug}/#book` : `${SITE}/#classes` },
    unsub,
  };
}

async function mailBooking(env, ctx, kind, b, s, cls, now, extra, run) {
  const m = bookingEmail(kind, b, s, cls, now, extra);
  const html = layout(m);
  return sendEmail(env, ctx, { to: b.email, name: b.name, subject: m.subject, html, text: plain(`${m.heading}\n\n${m.intro}\n\n${m.button ? m.button.label + ": " + m.button.href : ""}`), type: kind, ref: b.token, unsub: m.unsub }, run);
}

/* ---------------- Booking (POST /api/form, type "booking") ---------------- */

function checkBooking(d) {
  const bad = (field, error) => ({ error, field });
  const name = clean(d.name);
  if (name.replace(/^'/, "").length < 2 || hasLink(name)) return bad("name", "Enter your name.");
  const phone = mobile(d.phone);
  if (!phone) return bad("phone", "Enter a 10 digit mobile number.");
  const email = clean(d.email, 120).toLowerCase();
  if (!emailOk(email)) return bad("email", "Enter a valid email, for example you@example.com.");
  const place = clean(d.place);
  if (place.replace(/^'/, "").length < 2 || hasLink(place)) return bad("place", "Enter your city or area.");
  const slug = slugify(d.slug);
  const session = String(d.session || "");
  if (!slug || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(session)) return bad("session", "Choose a class time.");
  return { data: { name, phone, email, place, slug, session, daily: d.daily === true, every: d.every === true } };
}

export async function book(d, env, ctx) {
  const checked = checkBooking(d || {});
  if (checked.error) return json({ error: checked.error, field: checked.field }, 422);
  if (!env.DB) return json({ error: "not connected" }, 503);
  const b = checked.data;
  const now = Date.now();
  const t = await timetable(env, ctx);
  const cls = classOf(t, b.slug);
  if (!cls) return json({ error: "That class is not on the timetable.", field: "session" }, 422);
  if (cls.status !== "Active") return json({ error: `${cls.name} is paused for now. Pick another class.`, field: "session" }, 422);
  const s = findSession(t, b.slug, b.session);
  if (!s || s.end <= now || s.start - now > 8 * DAY) return json({ error: "That class time is no longer available. Pick another.", field: "session" }, 422);

  const today = istDay(now).date;
  // Counts emails, not bookings: booking the same class again re-sends the email without a new booking.
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_log WHERE at >= ? AND to_email = ? AND type IN ('link', 'confirm')").bind(today, b.email).first();
  if (count && count.n >= PER_EMAIL_DAILY_BOOKINGS) return json({ error: "That's a lot of bookings for one day. Message us on WhatsApp if you need more.", field: "email" }, 429);

  const soon = s.start - now <= REMIND_BEFORE;
  let row = await env.DB.prepare("SELECT * FROM bookings WHERE email = ? AND slug = ? AND session = ?").bind(b.email, b.slug, b.session).first();
  const again = !!(row && row.status !== "Cancelled");
  if (!again) {
    row = {
      token: token(),
      created_at: istStamp(now),
      name: b.name,
      phone: b.phone,
      email: b.email,
      place: b.place,
      slug: b.slug,
      class_name: cls.name,
      session: b.session,
      start_ms: s.start,
      end_ms: s.end,
      status: "Booked",
      daily: b.daily ? 1 : 0,
    };
    await env.DB.prepare(
      "INSERT INTO bookings (token, created_at, name, phone, email, place, slug, class_name, session, start_ms, end_ms, status, daily) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT (email, slug, session) DO UPDATE SET token = excluded.token, status = 'Booked', created_at = excluded.created_at, name = excluded.name, phone = excluded.phone, place = excluded.place"
    )
      .bind(row.token, row.created_at, row.name, row.phone, row.email, row.place, row.slug, row.class_name, row.session, row.start_ms, row.end_ms, row.status, row.daily)
      .run();
  }

  const kind = soon ? "link" : "confirm";
  const mailed = await mailBooking(env, ctx, kind, row, s, cls, now, { every: b.every });
  const status = soon ? "Link sent" : "Booked";
  await env.DB.prepare("UPDATE bookings SET status = ? WHERE token = ?").bind(status, row.token).run();
  if (again) mirror(env, ctx, "status", [{ id: row.token, status }]);
  else
    mirror(env, ctx, "booking", {
      id: row.token,
      at: row.created_at,
      name: row.name,
      phone: row.phone,
      email: row.email,
      place: row.place,
      cls: cls.name,
      session: `${dayLabel(s.date)}, ${clock(s.time)}`,
      status,
      daily: b.daily ? "yes" : "no",
    });

  if (b.daily) await subscribe(env, ctx, b);
  if (b.every) await subscribeClass(env, ctx, b, cls);

  return json({ ok: true, mode: kind, again, emailed: mailed === "sent" || mailed === "test", start: s.start, remindAt: s.start - REMIND_BEFORE, className: cls.name });
}

async function subscribe(env, ctx, b) {
  const existing = await env.DB.prepare("SELECT token, status FROM subscribers WHERE email = ?").bind(b.email).first();
  if (existing && existing.status === "Active") return;
  const tok = existing ? existing.token : token();
  const at = istStamp();
  await env.DB.prepare(
    "INSERT INTO subscribers (token, email, name, phone, place, created_at, status) VALUES (?, ?, ?, ?, ?, ?, 'Active') ON CONFLICT (email) DO UPDATE SET status = 'Active', name = excluded.name, phone = excluded.phone, place = excluded.place"
  )
    .bind(tok, b.email, b.name, b.phone, b.place, at)
    .run();
  mirror(env, ctx, "subscriber", { id: tok, at, name: b.name, email: b.email, phone: b.phone, place: b.place, status: "Active" });
}

/** "Email me the link 30 minutes before every <class>". */
async function subscribeClass(env, ctx, b, cls) {
  const existing = await env.DB.prepare("SELECT token, status FROM class_subs WHERE email = ? AND slug = ?").bind(b.email, b.slug).first();
  if (existing && existing.status === "Active") return;
  const tok = existing ? existing.token : token();
  const at = istStamp();
  await env.DB.prepare(
    "INSERT INTO class_subs (token, email, name, phone, place, slug, class_name, created_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active') " +
      "ON CONFLICT (email, slug) DO UPDATE SET status = 'Active', name = excluded.name, phone = excluded.phone, place = excluded.place"
  )
    .bind(tok, b.email, b.name, b.phone, b.place, b.slug, cls.name, at)
    .run();
  // Their booked session already gets its own reminder.
  await env.DB.prepare("INSERT OR IGNORE INTO class_sub_sent (token, session) VALUES (?, ?)").bind(tok, b.session).run();
  mirror(env, ctx, "classsub", { id: tok, at, name: b.name, email: b.email, phone: b.phone, place: b.place, cls: cls.name, status: "Active" });
}

/** Records who joined which session (once per person per session), for the leaderboard. */
async function attend(env, ctx, p, cls, s, via) {
  const at = istStamp();
  const r = await env.DB.prepare(
    "INSERT OR IGNORE INTO attendance (at, email, name, phone, slug, class_name, session, via) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(at, p.email, p.name || "", p.phone || "", s.slug, cls.name, s.key, via)
    .run();
  if (r && r.meta && r.meta.changes === 0) return;
  mirror(env, ctx, "attendance", { at, date: s.date, time: clock(s.time), cls: cls.name, teacher: cls.teacher || "", name: p.name || "", email: p.email, phone: p.phone || "", via });
}

/* ---------------- Pages: /join/... and /unsubscribe/... ---------------- */

function page(title, body, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | 1% Daily Healthy Wealthy</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0c;color:#f2efe9;font:16px/1.6 system-ui,Segoe UI,sans-serif;padding:24px}main{max-width:460px;text-align:center}img{width:72px;height:72px;border-radius:50%;background:#fff}h1{font:400 32px/1.15 Georgia,serif;margin:20px 0 10px}p{color:#bdb9b2;margin:0 0 18px}a.btn,button{display:inline-block;padding:13px 22px;border-radius:999px;background:#ff8a3d;color:#1a0f07;font-weight:600;text-decoration:none;border:0;font-size:16px;cursor:pointer}a{color:#ffb27a}</style></head>
<body><main><img src="/brand/logo-mark.png" alt="1% Daily Healthy Wealthy">${body}</main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Strict-Transport-Security": "max-age=31536000; includeSubDomains", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'", "Referrer-Policy": "no-referrer" } }
  );
}

/**
  /join/<booking token>
  /join/d/<morning email subscriber token>/<slug>/<YYYY-MM-DD>/<HHMM>
  /join/c/<class subscriber token>/<slug>/<YYYY-MM-DD>/<HHMM>
*/
export async function join(url, env, ctx, record = true) {
  if (!env.DB) return page("Not available", `<h1>Not available</h1><p>Please try again shortly.</p>`, 503);
  const parts = url.pathname.split("/").filter(Boolean); // ["join", ...]
  const now = Date.now();
  const t = await timetable(env, ctx);
  let slug, key, booking = null, person = null, via = "booking";
  if ((parts[1] === "d" || parts[1] === "c") && parts.length === 6) {
    const table = parts[1] === "d" ? "subscribers" : "class_subs";
    const sub = await env.DB.prepare(`SELECT * FROM ${table} WHERE token = ?`).bind(parts[2]).first();
    if (!sub || sub.status !== "Active" || (sub.slug && sub.slug !== slugify(parts[3])))
      return page("Link not valid", `<h1>This link has expired</h1><p>Book the class on the website to get a fresh link.</p><a class="btn" href="/#classes">See classes</a>`, 404);
    person = sub;
    via = parts[1] === "d" ? "morning email" : "every-class reminder";
    slug = slugify(parts[3]);
    key = `${parts[4]} ${parts[5].slice(0, 2)}:${parts[5].slice(2, 4)}`;
  } else if (parts.length === 2) {
    booking = await env.DB.prepare("SELECT * FROM bookings WHERE token = ?").bind(parts[1]).first();
    if (!booking) return page("Link not valid", `<h1>We couldn't find that booking</h1><p>Book the class again on the website to get a fresh link.</p><a class="btn" href="/#classes">See classes</a>`, 404);
    person = booking;
    slug = booking.slug;
    key = booking.session;
  } else return page("Not found", `<h1>Not found</h1><a class="btn" href="/">Go home</a>`, 404);

  const cls = classOf(t, slug);
  const s = findSession(t, slug, key);
  const name = esc((cls && cls.name) || (booking && booking.class_name) || "This class");
  if (!cls || !s || (booking && booking.status === "Cancelled")) {
    return page("Class not running", `<h1>${name} isn't running at this time</h1><p>It may have been moved or cancelled. See the latest times on the website.</p><a class="btn" href="/classes/${esc(slug)}/#book">Book another time</a>`, 410);
  }
  if (now < s.start - JOIN_OPENS) {
    const opens = istClock(s.start - JOIN_OPENS);
    return page("Too early", `<h1>${name} opens at ${opens}</h1><p>The class is ${esc(relDay(s.date, now).toLowerCase())} at ${clock(s.time)}. This link starts working 15 minutes before. Come back then.</p>`);
  }
  if (now > s.end) {
    return page("Class ended", `<h1>${name} has ended</h1><p>Book the next one and we'll send a fresh link.</p><a class="btn" href="/classes/${esc(slug)}/#book">Book the next class</a>`, 410);
  }
  if (!/^https:\/\/meet\.google\.com\//.test(cls.meet || "")) {
    return page("Link not ready", `<h1>The link isn't ready yet</h1><p>Please message us and we'll send it straight away.</p><a class="btn" href="${WHATSAPP}">WhatsApp us</a>`, 503);
  }
  if (record && booking && !booking.joined_at) {
    await env.DB.prepare("UPDATE bookings SET joined_at = ?, status = 'Joined' WHERE token = ?").bind(istStamp(now), booking.token).run();
    mirror(env, ctx, "status", [{ id: booking.token, status: "Joined" }]);
  }
  if (record) await attend(env, ctx, person, cls, s, via);
  return new Response(null, { status: 302, headers: { Location: cls.meet, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

/** /unsubscribe/<token>: GET shows a confirm button (mail scanners only GET); POST does it. */
export async function unsubscribe(request, url, env, ctx) {
  if (!env.DB) return page("Not available", `<h1>Not available</h1><p>Please try again shortly.</p>`, 503);
  const tok = url.pathname.split("/")[2] || "";
  const sub = await env.DB.prepare("SELECT token, email, status FROM subscribers WHERE token = ?").bind(tok).first();
  const csub = sub ? null : await env.DB.prepare("SELECT token, class_name FROM class_subs WHERE token = ?").bind(tok).first();
  const booking = sub || csub ? null : await env.DB.prepare("SELECT token, email, class_name, session, status FROM bookings WHERE token = ?").bind(tok).first();
  if (!sub && !csub && !booking) return page("Not found", `<h1>Link not recognised</h1><p>Email ${FROM.email} and we'll take you off the list.</p>`, 404);
  const what = sub ? "the 5:00 am morning email" : csub ? `the link before every ${esc(csub.class_name)} class` : `reminders for ${esc(booking.class_name)} on ${dayLabel(booking.session.slice(0, 10))}`;
  if (request.method !== "POST") {
    return page("Stop emails", `<h1>Stop ${what}?</h1><form method="post"><button type="submit">Yes, stop these emails</button></form>`);
  }
  if (sub) {
    await env.DB.prepare("UPDATE subscribers SET status = 'Unsubscribed' WHERE token = ?").bind(tok).run();
    mirror(env, ctx, "subscriber", { id: tok, status: "Unsubscribed" });
  } else if (csub) {
    await env.DB.prepare("UPDATE class_subs SET status = 'Unsubscribed' WHERE token = ?").bind(tok).run();
    mirror(env, ctx, "classsub", { id: tok, status: "Unsubscribed" });
  } else {
    await env.DB.prepare("UPDATE bookings SET status = 'Cancelled' WHERE token = ?").bind(tok).run();
    mirror(env, ctx, "status", [{ id: tok, status: "Cancelled by member" }]);
  }
  return page("Done", `<h1>Done</h1><p>You won't get ${what} any more.</p><a class="btn" href="/">Back to the site</a>`);
}

/* ---------------- Cron ---------------- */

/** Every 5 minutes: 30-minute reminders, and notices for sessions that were moved, cancelled or paused. */
export async function tick(env, ctx) {
  if (!env.DB) return;
  const now = Date.now();
  const t = await timetable(env, ctx, true);
  const changes = [];
  const run = await startRun(env);
  try {
    await sendDue(env, ctx, t, now, run, changes);
    // The morning email, from 5:00 IST. A long list carries on in the next runs, until 6:50.
    const hm = istStamp(now).slice(11, 16);
    if (!runOver(run) && hm >= "05:00" && hm < "06:50") await sendMorning(env, ctx, t, now, run);
  } finally {
    await endRun(env, ctx, run);
  }
  if (changes.length) await mirror(env, ctx, "status", changes);
}

async function sendDue(env, ctx, t, now, run, changes) {
  const due = await env.DB.prepare("SELECT * FROM bookings WHERE status = 'Booked' AND start_ms - ? <= ? AND end_ms > ? ORDER BY start_ms LIMIT 200").bind(now, REMIND_BEFORE, now).all();
  for (const b of due.results || []) {
    if (runOver(run)) return;
    const s = findSession(t, b.slug, b.session);
    if (!s) continue; // handled below as a cancellation
    const r = await mailBooking(env, ctx, "reminder", b, s, classOf(t, b.slug), now, undefined, run);
    if (r === "retry") continue; // still "Booked", so the next run tries again
    run.reminded.push(b.token);
    changes.push({ id: b.token, status: r === "failed" ? "Reminder failed" : "Reminded" });
  }

  // "Before every <class>": the link for each session starting in the next 30 minutes.
  const soon = upcoming(t, now, { days: 1 }).filter((s) => s.start > now && s.start - now <= REMIND_BEFORE);
  for (const s of soon) {
    if (runOver(run)) return;
    const cls = classOf(t, s.slug);
    const subs = await env.DB.prepare(
      "SELECT c.* FROM class_subs c WHERE c.slug = ? AND c.status = 'Active' " +
        "AND NOT EXISTS (SELECT 1 FROM class_sub_sent x WHERE x.token = c.token AND x.session = ?) " +
        "AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.email = c.email AND b.slug = c.slug AND b.session = ? AND b.status != 'Cancelled') LIMIT 250"
    )
      .bind(s.slug, s.key, s.key)
      .all();
    for (const c of subs.results || []) {
      if (runOver(run)) return;
      const first = String(c.name || "").split(" ")[0] || "there";
      const unsub = unsubUrl(c.token);
      const m = {
        heading: `${esc(cls.name)} ${startsText(s, now)}.`,
        intro: `See you at <b>${clock(s.time)}</b>, ${esc(first)}. Tap below to join on Google Meet.`,
        rows: [
          ["Class", cls.name],
          ["When", `${dayLabel(s.date)}, ${clock(s.time)} IST`],
          ["Teacher", cls.teacher],
          ["Length", `${cls.duration} min, live on Google Meet`],
        ],
        button: { label: `Join ${cls.name}`, href: `${SITE}/join/c/${c.token}/${s.slug}/${s.date}/${s.time.replace(":", "")}` },
        note: `You get this before every ${esc(cls.name)} class. The link opens 15 minutes before and works until the class ends.`,
        unsub,
      };
      const r = await sendEmail(env, ctx, {
        to: c.email,
        name: c.name,
        subject: startsSubject(cls, s, now),
        html: layout(m),
        text: plain(`${m.heading}\n\n${m.intro}\n\n${m.button.label}: ${m.button.href}`),
        type: "every-class",
        ref: c.token,
        unsub,
      }, run);
      if (r !== "retry") run.marks.push([c.token, s.key]);
    }
  }

  // Only trust the sheet for cancellations; never cancel bookings because the sheet could not be
  // read, or because the Schedule tab is empty for a moment while someone is editing it.
  if (t.source === "sheet" && t.slots.length) {
    const ahead = await env.DB.prepare("SELECT * FROM bookings WHERE status IN ('Booked', 'Reminded', 'Link sent') AND end_ms > ? ORDER BY start_ms LIMIT 1000").bind(now).all();
    for (const b of ahead.results || []) {
      if (findSession(t, b.slug, b.session)) continue;
      if (runOver(run)) return;
      const cls = classOf(t, b.slug);
      const date = b.session.slice(0, 10);
      const cancel = t.cancellations.find((c) => c.date === date && (c.slug === b.slug || c.slug === "all"));
      const next = upcoming(t, now, { slug: b.slug })[0];
      const r = await mailBooking(env, ctx, "cancelled", b, null, cls, now, { next, paused: cls && cls.status === "Paused", reason: cancel && cancel.reason }, run);
      if (r === "retry") continue;
      run.cancelled.push(b.token);
      changes.push({ id: b.token, status: cls && cls.status === "Paused" ? "Cancelled (class paused)" : "Cancelled (time changed or cancelled)" });
    }
  }
}

/** 21:00 IST: tidy yesterday's form counters. (The morning email replaced the 9 pm schedule.) */
export async function nightly(env) {
  if (!env.DB) return;
  await env.DB.prepare("DELETE FROM meta WHERE key >= 'lim:' AND key < ?").bind("lim:" + istDay(Date.now()).date).run().catch(() => {});
}

/*
  5:00 IST: to everyone on the daily list, one email with the day's quote (the sheet's Quotes tab,
  or the starter list) and a Join link for each of today's sessions. One email per person per day
  keeps well inside the daily email limit.
*/
async function sendMorning(env, ctx, t, now, run) {
  const today = istDay(now).date;
  const mark = "morning:" + today;
  // Set once everyone has had today's email.
  if (await env.DB.prepare("SELECT value FROM meta WHERE key = ?").bind(mark).first()) return;
  const sessions = upcoming(t, now, { days: 1 }).filter((s) => s.date === today);
  if (!sessions.length) return;
  const quote = quoteFor(t.quotes && t.quotes.length ? t.quotes : STARTER_QUOTES, today);
  const subs = await env.DB.prepare(
    "SELECT * FROM subscribers s WHERE s.status = 'Active' AND NOT EXISTS (SELECT 1 FROM class_sub_sent x WHERE x.token = s.token AND x.session = ?) LIMIT 250"
  ).bind(mark).all();
  let waiting = 0;
  const quoteHtml = quote
    ? `<span style="display:block;margin:0 0 20px;padding:16px 20px;border-left:3px solid #047409;background:#f4f8f2;font-family:Georgia,serif;font-size:19px;line-height:1.5;color:#021b45;">&ldquo;${esc(quote.text)}&rdquo;${quote.by ? `<span style="display:block;margin-top:8px;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:13px;color:#6b7280;">${esc(quote.by)}</span>` : ""}</span>`
    : "";
  for (const sub of subs.results || []) {
    if (runOver(run)) return;
    const first = String(sub.name || "").split(" ")[0] || "there";
    const rows = sessions.map((s) => {
      const cls = classOf(t, s.slug);
      const link = `${SITE}/join/d/${sub.token}/${s.slug}/${s.date}/${s.time.replace(":", "")}`;
      return [clock(s.time), `${esc(s.name)}${cls && cls.teacher ? ` with ${esc(cls.teacher)}` : ""} &nbsp;<a href="${link}" style="color:#047409;">Join</a>`, true];
    });
    const unsub = unsubUrl(sub.token);
    const m = {
      heading: `Good morning, ${esc(first)}`,
      intro: `${quoteHtml}Here are today's sessions, <b>${dayLabel(today)}</b>. Each Join link opens 15 minutes before its session.`,
      rows,
      note: "Times are India time (IST). Stock market trading awareness follows the 6:10 session on the same Meet link. Not your thing any more? Use the link below to stop these emails.",
      unsub,
    };
    const r = await sendEmail(env, ctx, {
      to: sub.email,
      name: sub.name,
      subject: `Good morning: today's sessions, ${dayLabel(today)}`,
      html: layout(m),
      text: plain(`Good morning, ${first}\n\n${quote ? `"${quote.text}"${quote.by ? ` (${quote.by})` : ""}\n\n` : ""}` + sessions.map((s) => `${clock(s.time)} ${s.name}: ${SITE}/join/d/${sub.token}/${s.slug}/${s.date}/${s.time.replace(":", "")}`).join("\n")),
      type: "morning",
      ref: sub.token,
      unsub,
    }, run);
    if (r === "retry") waiting += 1;
    else run.marks.push([sub.token, mark]);
  }
  if (!waiting && (subs.results || []).length < 250)
    await env.DB.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)").bind(mark, istStamp(now)).run();
}
