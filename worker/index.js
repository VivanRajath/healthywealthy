import { book, hasLink, join, mirror, nightly, publicTimetable, refreshTimetable, sameSecret, tick, unsubscribe, withinDaily } from "./classes.js";
import { leaderboardApi, rebuildBoard, refreshBoard } from "./leaderboard.js";

/*
  Live market data for the site.
  Everything except /api/* is served straight from the static build (see wrangler.jsonc).
  Quotes come from Yahoo Finance's public chart endpoint and are cached at the edge,
  so visitors never call Yahoo themselves and the page stays fast.
*/

// Site symbol -> Yahoo symbol. Only these are served, so the API cannot be used as an open proxy.
const SYMBOLS = {
  "NIFTY 50": "^NSEI",
  SENSEX: "^BSESN",
  "BANK NIFTY": "^NSEBANK",
  "NIFTY IT": "^CNXIT",
  RELIANCE: "RELIANCE.NS",
  HDFCBANK: "HDFCBANK.NS",
  TCS: "TCS.NS",
  INFY: "INFY.NS",
  ICICIBANK: "ICICIBANK.NS",
  TMPV: "TMPV.NS",
  ITC: "ITC.NS",
  GOLDBEES: "GOLDBEES.NS",
  // Sector indices for the heat map.
  ENERGY: "^CNXENERGY",
  AUTO: "^CNXAUTO",
  FMCG: "^CNXFMCG",
  PHARMA: "^CNXPHARMA",
  METAL: "^CNXMETAL",
  REALTY: "^CNXREALTY",
  MEDIA: "^CNXMEDIA",
};

const RANGES = {
  "1D": ["1d", "5m"],
  "1W": ["5d", "30m"],
  "1M": ["1mo", "1d"],
  "1Y": ["1y", "1wk"],
  "5Y": ["5y", "1mo"],
};

/*
  Upstream balancing. Yahoo serves the same data from two hosts. Each call starts on a random one
  (spreading load across both), gives up on a slow host after a few seconds, and fails over to the other.
  A host that keeps failing is skipped for a short while so visitors do not wait on it.
*/
const HOSTS = ["query1", "query2"];
const UPSTREAM_TIMEOUT = 5000;
const COOL_DOWN = 30000;
const downUntil = {};

async function upstream(path) {
  const now = Date.now();
  const order = Math.random() < 0.5 ? [...HOSTS] : [...HOSTS].reverse();
  // Healthy hosts first; a host in cool-down is still tried last rather than not at all.
  order.sort((a, b) => (downUntil[a] > now) - (downUntil[b] > now));
  for (const host of order) {
    try {
      const r = await fetch(`https://${host}.finance.yahoo.com${path}`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; site-market-widget)", Accept: "application/json" },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT),
      });
      if (r.ok) {
        delete downUntil[host];
        return await r.json();
      }
      if (r.status === 429 || r.status >= 500) downUntil[host] = Date.now() + COOL_DOWN;
    } catch {
      downUntil[host] = Date.now() + COOL_DOWN;
    }
  }
  return null;
}

async function chart(yahoo, range, interval) {
  const j = await upstream(`/v8/finance/chart/${encodeURIComponent(yahoo)}?range=${range}&interval=${interval}`);
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (res) return res;
  throw new Error("quote unavailable: " + yahoo);
}

const round = (v) => Math.round(v * 100) / 100;

function isOpen(meta) {
  const p = meta.currentTradingPeriod && meta.currentTradingPeriod.regular;
  const now = Date.now() / 1000;
  return !!p && now >= p.start && now < p.end && meta.regularMarketTime >= p.start;
}

async function quotes() {
  const entries = await Promise.all(
    Object.entries(SYMBOLS).map(async ([sym, y]) => {
      try {
        const res = await chart(y, "1d", "5m");
        const closes = ((res.indicators.quote[0] || {}).close || []).filter((v) => v != null);
        // About 40 points is plenty for a sparkline.
        const step = Math.max(1, Math.ceil(closes.length / 40));
        const spark = closes.filter((_, i) => i % step === 0 || i === closes.length - 1).map(round);
        const m = res.meta;
        return [sym, { price: m.regularMarketPrice, prevClose: m.chartPreviousClose ?? m.previousClose, spark, open: isOpen(m), time: m.regularMarketTime }];
      } catch {
        return [sym, null];
      }
    })
  );
  const list = Object.fromEntries(entries.filter(([, v]) => v));
  if (!Object.keys(list).length) throw new Error("no quotes");
  const nifty = list["NIFTY 50"];
  return { open: nifty ? nifty.open : false, time: nifty ? nifty.time : null, quotes: list };
}

async function candles(sym, tf) {
  const [range, interval] = RANGES[tf];
  const res = await chart(SYMBOLS[sym], range, interval);
  const q = res.indicators.quote[0] || {};
  const out = [];
  (res.timestamp || []).forEach((t, i) => {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o == null || h == null || l == null || c == null) return;
    out.push({ t, o: round(o), h: round(h), l: round(l), c: round(c), v: q.volume ? q.volume[i] || 0 : 0 });
  });
  return { open: isOpen(res.meta), candles: out };
}

/*
  Stock lookup: any NSE or BSE listing, found by name or symbol. Only Indian listings (.NS, .BO)
  are served, so these endpoints cannot be used as an open proxy either.
*/
const EXCHANGES = { NSI: "NSE", BSE: "BSE" };

async function search(q) {
  const j = await upstream(`/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0&listsCount=0`);
  if (j) {
    const results = ((j && j.quotes) || [])
      .filter((x) => EXCHANGES[x.exchange] && /\.(NS|BO)$/.test(x.symbol || "") && (x.quoteType === "EQUITY" || x.quoteType === "ETF"))
      .slice(0, 8)
      .map((x) => ({ symbol: x.symbol, code: x.symbol.replace(/\.(NS|BO)$/, ""), name: x.longname || x.shortname || x.symbol, exchange: EXCHANGES[x.exchange] }));
    return { results };
  }
  throw new Error("search unavailable");
}

async function lookup(symbol) {
  const res = await chart(symbol, "1d", "5m");
  const m = res.meta;
  const closes = ((res.indicators.quote[0] || {}).close || []).filter((v) => v != null);
  const step = Math.max(1, Math.ceil(closes.length / 40));
  const spark = closes.filter((_, i) => i % step === 0 || i === closes.length - 1).map(round);
  return {
    symbol,
    code: symbol.replace(/\.(NS|BO)$/, ""),
    exchange: symbol.endsWith(".BO") ? "BSE" : "NSE",
    name: m.longName || m.shortName || symbol,
    price: m.regularMarketPrice,
    prevClose: m.chartPreviousClose ?? m.previousClose,
    high: m.regularMarketDayHigh,
    low: m.regularMarketDayLow,
    yearHigh: m.fiftyTwoWeekHigh,
    yearLow: m.fiftyTwoWeekLow,
    spark,
    open: isOpen(m),
    time: m.regularMarketTime,
  };
}

const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

const json = (body, maxAge, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...SECURITY, "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store", ...extra },
  });

async function api(url) {
  if (url.pathname === "/api/quotes") {
    const q = await quotes();
    return json(q, q.open ? 15 : 300);
  }
  if (url.pathname === "/api/chart") {
    const sym = url.searchParams.get("sym");
    const tf = url.searchParams.get("tf");
    if (!SYMBOLS[sym] || !RANGES[tf]) return json({ error: "unknown symbol or timeframe" }, 3600, 400);
    const c = await candles(sym, tf);
    return json(c, tf === "1D" && c.open ? 30 : tf === "1D" || tf === "1W" ? 300 : 3600);
  }
  if (url.pathname === "/api/search") {
    const q = (url.searchParams.get("q") || "").trim();
    if (!/^[\p{L}\p{N} &.\-]{1,40}$/u.test(q)) return json({ results: [] }, 3600);
    return json(await search(q), 86400);
  }
  if (url.pathname === "/api/quote") {
    const sym = (url.searchParams.get("sym") || "").toUpperCase();
    if (!/^[A-Z0-9&-]{1,20}\.(NS|BO)$/.test(sym)) return json({ error: "unknown symbol" }, 3600, 400);
    const q = await lookup(sym);
    return json(q, q.open ? 30 : 300);
  }
  return json({ error: "not found" }, 60, 404);
}

/*
  Forms: the launch registration (/registration and the Join popup) and the enquiry form.
  The browser posts here; the Worker checks every field and forwards the entry to a Google
  Apps Script (see google/forms.gs), which writes it to the sheet and emails the reply.
  The script's address and a shared secret are Worker secrets (SHEETS_URL, FORM_SECRET),
  so the script cannot be filled with junk by calling it directly.
*/
const GENDERS = ["Male", "Female", "Others"];
const INTERESTS = ["Daily yoga sessions", "Copy-trading", "30 day challenge", "Both health and wealth"];
const SOURCES = ["Registration page", "Join popup"];

// Text for the sheet: trimmed, single line unless allowed, capped, and never read as a formula.
const clean = (v, max = 80, lines = false) => {
  let t = String(v ?? "").replace(lines ? /[^\S\n]+/g : /\s+/g, " ").trim().slice(0, max);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return t;
};
const mobile = (v) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};
const emailOk = (v) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v);

function checkForm(type, d) {
  const bad = (field, msg) => ({ error: msg, field });
  if (type === "registration") {
    const source = SOURCES.includes(d.source) ? d.source : "Registration page";
    const full = source === "Registration page";
    const name = clean(d.name);
    if (name.length < 2 || hasLink(name)) return bad("name", "Enter your full name.");
    const gender = GENDERS.includes(d.gender) ? d.gender : "";
    if (full && !gender) return bad("gender", "Choose an option.");
    const phone = mobile(d.phone);
    if (!phone) return bad("phone", "Enter a 10 digit mobile number.");
    const same = d.whatsappSame !== false;
    const whatsapp = same ? phone : mobile(d.whatsapp);
    if (!whatsapp) return bad("whatsapp", "Enter your 10 digit WhatsApp number.");
    const email = clean(d.email, 120).toLowerCase();
    if (!emailOk(email)) return bad("email", "Enter a valid email address.");
    const dob = String(d.dob || "");
    const today = new Date().toISOString().slice(0, 10);
    const real = /^\d{4}-\d{2}-\d{2}$/.test(dob) && !Number.isNaN(Date.parse(dob)) && new Date(dob).toISOString().slice(0, 10) === dob;
    if (!real || dob < "1900-01-01" || dob > today) return bad("dob", "Check the date of birth.");
    const place = clean(d.place);
    if ((full && place.length < 2) || hasLink(place)) return bad("place", "Enter your city or area.");
    if (full && d.consent !== true) return bad("consent", "Tick the box so we can contact you.");
    return { data: { source, name, gender, phone, whatsapp, email, dob, place } };
  }
  if (type === "enquiry") {
    const name = clean(d.name);
    if (name.length < 2 || hasLink(name)) return bad("name", "Enter your name so we know who to reply to.");
    const phone = mobile(d.phone);
    if (!phone) return bad("phone", "Enter a 10 digit mobile number.");
    const email = clean(d.email, 120).toLowerCase();
    if (email && !emailOk(email)) return bad("email", "Check the email address, it looks incomplete.");
    const interests = (Array.isArray(d.interests) ? d.interests : []).filter((x) => INTERESTS.includes(x));
    const message = clean(d.message, 1000, true);
    if (d.consent !== true) return bad("consent", "Tick the box so we can contact you.");
    return { data: { name, phone, email, interests: interests.join(", "), message } };
  }
  return bad("", "Unknown form.");
}

/*
  Daily limits on top of the per-minute one. Every form sends an email, so without these someone
  could fill the sheet, or have us email a stranger over and over. The visitor limit is generous
  because many phones on one mobile network share an address. Addresses are stored scrambled.
*/
const PER_VISITOR_DAILY = 100;
const PER_EMAIL_DAILY = 5;

async function visitorKey(request, env) {
  let ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (ip.includes(":")) ip = ip.split(":").slice(0, 4).join(":"); // one home or phone has a whole IPv6 block
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((env.FORM_SECRET || "") + ip));
  return "ip:" + [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const tooMany = () => json({ error: "Too many tries today. Please message us on WhatsApp instead." }, 0, 429);

async function handleForm(request, env, ctx) {
  const url = new URL(request.url);
  // Only this site's own pages may post (stops other sites using the form).
  const origin = request.headers.get("Origin") || "";
  const okOrigin = origin === url.origin || /^https:\/\/(www\.)?healthywealthy\.club$/.test(origin);
  if (!okOrigin) return json({ error: "forbidden" }, 0, 403);
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) return json({ error: "bad request" }, 0, 415);

  if (env.FORM_LIMIT) {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    try {
      const { success } = await env.FORM_LIMIT.limit({ key: ip });
      if (!success) return json({ error: "Too many tries. Please wait a minute and try again." }, 0, 429, { "Retry-After": "60" });
    } catch {}
  }

  if (Number(request.headers.get("Content-Length")) > 32000) return json({ error: "bad request" }, 0, 413);
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: "bad request" }, 0, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad request" }, 0, 400);
  }
  // Hidden field that people never fill in; bots usually do. Pretend it worked.
  if (body && body.website) return json({ ok: true }, 0);

  const type = body && body.type;
  if (!(await withinDaily(env, await visitorKey(request, env), PER_VISITOR_DAILY))) return tooMany();
  // Class bookings are handled by worker/classes.js (D1, reminders, Brevo).
  if (type === "booking") return book(body.data, env, ctx);
  const checked = checkForm(type, (body && body.data) || {});
  if (checked.error) return json({ error: checked.error, field: checked.field }, 0, 422);

  if (checked.data.email && !(await withinDaily(env, "to:" + checked.data.email, PER_EMAIL_DAILY))) return tooMany();

  if (!env.SHEETS_URL || !env.FORM_SECRET) return json({ error: "not connected" }, 0, 503);
  try {
    const r = await fetch(env.SHEETS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.FORM_SECRET, type, data: checked.data }),
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    const out = await r.json().catch(() => null);
    if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || "script error " + r.status);
    return json({ ok: true, emailed: !!out.emailed }, 0);
  } catch (e) {
    console.log("form forward failed", type, String(e));
    return json({ error: "save failed" }, 0, 502);
  }
}

// Rate limit per visitor (Cloudflare's rate limiting binding, see wrangler.jsonc).
async function overLimit(request, env) {
  if (!env.API_LIMIT) return false;
  try {
    const { success } = await env.API_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
    return !success;
  } catch {
    return false; // If the limiter itself fails, serve the request rather than block real visitors.
  }
}

// Visitors asking for the same thing at the same moment share one upstream call (per edge location).
const inflight = new Map();

function shared(key, make) {
  let p = inflight.get(key);
  if (!p) {
    p = make().finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return p;
}

// A copy of every good answer is kept for a day, so the site still shows the last prices if Yahoo is down.
const STALE_FOR = 86400;
const staleKey = (url) => new Request("https://stale.internal" + url.pathname + url.search, { method: "GET" });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Names, phones and join links must never travel over plain http.
    if (url.protocol === "http:" && /(^|\.)healthywealthy\.club$/.test(url.hostname)) {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    const ours = /^\/(api|join|unsubscribe)\//.test(url.pathname);
    if (ours && url.pathname !== "/api/form" && (await overLimit(request, env)))
      return json({ error: "too many requests, try again in a minute" }, 0, 429, { "Retry-After": "60" });
    // Join links in class emails, and unsubscribe links (worker/classes.js). Only a real visit counts as attendance.
    if (url.pathname.startsWith("/join/")) return join(url, env, ctx, request.method === "GET");
    if (url.pathname.startsWith("/unsubscribe/")) return unsubscribe(request, url, env, ctx);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    // Forms are the only thing that can be posted.
    if (url.pathname === "/api/form") {
      if (request.method !== "POST") return json({ error: "method not allowed" }, 0, 405, { Allow: "POST" });
      return handleForm(request, env, ctx);
    }
    if (request.method === "POST" && Number(request.headers.get("Content-Length")) > 1000000) return json({ error: "too large" }, 0, 413);
    // The class timetable from the sheet, without Meet links.
    if (url.pathname === "/api/timetable/refresh" && request.method === "POST") return refreshTimetable(request, env, ctx);
    if (url.pathname === "/api/timetable" && request.method === "GET") return publicTimetable(env, ctx);
    // The challenge leaderboard, rebuilt every night at 9 pm.
    if (url.pathname === "/api/leaderboard/refresh" && request.method === "POST") return refreshBoard(request, env, sameSecret);
    if (url.pathname === "/api/leaderboard" && request.method === "GET") return leaderboardApi(env);
    // Everything else in the API only reads.
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method not allowed" }, 0, 405, { Allow: "GET, HEAD" });
    // Long query strings are never needed and only make cache keys and logs bigger.
    if (url.search.length > 120) return json({ error: "bad request" }, 0, 400);

    // Edge cache: one Yahoo round trip serves every visitor for the cache lifetime.
    const cache = typeof caches !== "undefined" ? caches.default : null;
    const key = new Request(url.origin + url.pathname + url.search, { method: "GET" });
    if (cache) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const { status, headers, body } = await shared(key.url, async () => {
        const r = await api(url);
        const out = { status: r.status, headers: [...r.headers], body: await r.text() };
        if (cache && out.status === 200) {
          ctx.waitUntil(cache.put(key, new Response(out.body, { status: 200, headers: out.headers })));
          ctx.waitUntil(cache.put(staleKey(url), new Response(out.body, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${STALE_FOR}` } })));
        }
        return out;
      });
      return new Response(request.method === "HEAD" ? null : body, { status, headers });
    } catch {
      const old = cache && (await cache.match(staleKey(url)));
      if (old) return json(JSON.parse(await old.text()), 15, 200, { "X-Data": "stale" });
      return json({ error: "market data unavailable" }, 0, 502);
    }
  },

  // Cron (wrangler.jsonc): every 5 minutes for reminders, and 15:30 UTC (21:00 IST) for tomorrow's schedule.
  async scheduled(event, env, ctx) {
    if (event.cron === "30 15 * * *") {
      await rebuildBoard(env, ctx, mirror).catch((e) => console.log("leaderboard failed", String(e)));
      await nightly(env, ctx);
    }
    else await tick(env, ctx);
  },
};
