"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { initialQuotes, rng, gauss, type Quote } from "@/lib/market";

type Ctx = {
  // Gold first, then the coins.
  quotes: Quote[];
  gold: Quote;
  // True once real prices have loaded from /api/quotes.
  live: boolean;
  // True while the gold market is trading (it closes at weekends; crypto never closes).
  open: boolean;
};
const MarketContext = createContext<Ctx | null>(null);

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error("useMarket must be used inside MarketProvider");
  return ctx;
}

type Feed = { open: boolean; quotes: Record<string, { price: number; prevClose: number; spark: number[] }> };

const merge = (list: Quote[], f: Feed) =>
  list.map((q) => {
    const n = f.quotes[q.sym];
    return n ? { ...q, price: n.price, prevClose: n.prevClose, spark: n.spark } : q;
  });

/* Random walk, used only when the live feed cannot be reached (local preview). */
function step(list: Quote[], r: () => number, vol: number): Quote[] {
  return list.map((q) => {
    if (r() > 0.55) return q;
    return { ...q, price: Math.max(0.00001, q.price * (1 + gauss(r) * vol)) };
  });
}

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [quotes, setQuotes] = useState(initialQuotes);
  const [live, setLive] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    let isLive = false;
    let timer = 0;

    const pull = async () => {
      if (document.hidden) return;
      try {
        // no-store: Cloudflare tells browsers to keep API answers for hours; the Worker caches them briefly instead.
        const r = await fetch("/api/quotes", { cache: "no-store" });
        if (!r.ok) throw new Error(String(r.status));
        const f: Feed = await r.json();
        if (!alive) return;
        isLive = true;
        setLive(true);
        setOpen(f.open);
        setQuotes((l) => merge(l, f));
        // Crypto trades around the clock, so keep refreshing.
        window.clearTimeout(timer);
        timer = window.setTimeout(pull, 20000);
      } catch {
        if (!alive || !isLive) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(pull, 30000);
      }
    };
    pull();
    const onShow = () => !document.hidden && pull();
    document.addEventListener("visibilitychange", onShow);

    // Until live data arrives (or if it never does), keep the preview moving.
    const r = rng(Date.now() % 100000);
    const sim = window.setInterval(() => {
      if (document.hidden || isLive) return;
      setQuotes((l) => step(l, r, 0.0006));
    }, 1600);

    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearInterval(sim);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  return <MarketContext.Provider value={{ quotes, gold: quotes[0], live, open }}>{children}</MarketContext.Provider>;
}
