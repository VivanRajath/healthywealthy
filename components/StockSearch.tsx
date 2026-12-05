"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X, LoaderCircle } from "lucide-react";
import { fmt } from "@/lib/market";

/*
  Look up any NSE or BSE stock by name or symbol and see its live price.
  Search and prices come from the site's own worker (/api/search, /api/quote in worker/index.js),
  which only serves Indian listings and caches every answer at the edge.
*/

type Result = { symbol: string; code: string; name: string; exchange: string };
type Look = Result & {
  price: number;
  prevClose: number;
  high?: number;
  low?: number;
  yearHigh?: number;
  yearLow?: number;
  spark: number[];
  open: boolean;
  time: number;
};

const quick = ["Tata Steel", "SBI", "Bajaj Finance", "Asian Paints", "Infosys", "Adani"];

function Line({ pts, up }: { pts: number[]; up: boolean }) {
  if (pts.length < 2) return null;
  const w = 300, h = 64;
  const min = Math.min(...pts), max = Math.max(...pts);
  const d = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * w).toFixed(1)} ${(h - ((v - min) / (max - min || 1)) * (h - 6) - 3).toFixed(1)}`).join(" ");
  return (
    <svg className={`lookup__line ${up ? "is-up" : "is-down"}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function StockSearch() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pick, setPick] = useState<Look | null>(null);
  const [loadingSym, setLoadingSym] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // Search as you type, after a short pause.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults(null);
      setError("");
      return;
    }
    const ctl = new AbortController();
    const t = window.setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal });
        if (!r.ok) throw new Error();
        const j = (await r.json()) as { results: Result[] };
        setResults(j.results);
        setError("");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Search is unavailable right now. Try again in a moment.");
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => {
      ctl.abort();
      window.clearTimeout(t);
    };
  }, [q]);

  const load = async (r: Result) => {
    setLoadingSym(r.symbol);
    try {
      const res = await fetch(`/api/quote?sym=${encodeURIComponent(r.symbol)}`);
      if (!res.ok) throw new Error();
      setPick((await res.json()) as Look);
      setResults(null);
      setError("");
    } catch {
      setError(`Could not load ${r.code} right now. Try again in a moment.`);
    } finally {
      setLoadingSym("");
    }
  };

  // Keep the picked price fresh while the market is open.
  useEffect(() => {
    if (!pick || !pick.open) return;
    const id = window.setInterval(async () => {
      try {
        const r = await fetch(`/api/quote?sym=${encodeURIComponent(pick.symbol)}`);
        if (r.ok) setPick((await r.json()) as Look);
      } catch {}
    }, 30000);
    return () => window.clearInterval(id);
  }, [pick]);

  const chg = pick ? pick.price - pick.prevClose : 0;
  const pc = pick && pick.prevClose ? (chg / pick.prevClose) * 100 : 0;
  const up = chg >= 0;

  return (
    <div className="lookup">
      <div className="terminal__sub lookup__head">
        <span>Look up a stock</span>
        <span>NSE, BSE</span>
      </div>

      <div className="lookup__body">
        <label className="lookup__field">
          <Search size={16} aria-hidden />
          <input
            ref={input}
            type="search"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Company name or symbol"
            aria-label="Search NSE and BSE stocks"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {busy ? (
            <LoaderCircle size={16} className="lookup__spin" aria-hidden />
          ) : (
            q && (
              <button type="button" className="lookup__clear" aria-label="Clear search" onClick={() => (setQ(""), input.current?.focus())}>
                <X size={15} />
              </button>
            )
          )}
        </label>

        {results ? (
          results.length ? (
            <ul className="lookup__results" aria-label="Matching stocks">
              {results.map((r) => (
                <li key={r.symbol}>
                  <button type="button" onClick={() => load(r)} disabled={!!loadingSym}>
                    <span>
                      <strong>{r.code}</strong>
                      <small>{r.name}</small>
                    </span>
                    <em>{loadingSym === r.symbol ? "Loading" : r.exchange}</em>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lookup__msg">No NSE or BSE stock matches “{q.trim()}”.</p>
          )
        ) : (
          !pick && (
            <div className="lookup__quick">
              <span>Try</span>
              {quick.map((t) => (
                <button type="button" key={t} onClick={() => setQ(t)}>
                  {t}
                </button>
              ))}
            </div>
          )
        )}

        {error && (
          <p className="lookup__msg lookup__msg--err" role="alert">
            {error}
          </p>
        )}

        {pick && !results && (
          <div className="lookup__card" aria-live="polite">
            <div className="lookup__title">
              <span>
                <strong>{pick.code}</strong>
                <small>
                  {pick.name}, {pick.exchange}
                </small>
              </span>
              <button type="button" className="lookup__clear" aria-label="Close this stock" onClick={() => setPick(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="lookup__price">
              <b>₹{fmt(pick.price)}</b>
              <span className={up ? "is-up" : "is-down"}>
                {up ? "+" : ""}
                {fmt(chg)} ({up ? "+" : ""}
                {pc.toFixed(2)}%)
              </span>
            </div>
            <Line pts={[...pick.spark, pick.price]} up={up} />
            <dl className="lookup__facts">
              {pick.low != null && pick.high != null && (
                <div>
                  <dt>Day range</dt>
                  <dd>
                    {fmt(pick.low)} to {fmt(pick.high)}
                  </dd>
                </div>
              )}
              <div>
                <dt>Previous close</dt>
                <dd>{fmt(pick.prevClose)}</dd>
              </div>
              {pick.yearLow != null && pick.yearHigh != null && (
                <div>
                  <dt>52 week range</dt>
                  <dd>
                    {fmt(pick.yearLow)} to {fmt(pick.yearHigh)}
                  </dd>
                </div>
              )}
            </dl>
            <p className="lookup__time">
              {pick.open ? "Market open, updates every 30 seconds." : "Market closed, last traded price."} May be delayed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
