"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { initialQuotes, type Quote } from "@/lib/market";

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

    return () => {
      alive = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  return <MarketContext.Provider value={{ quotes, gold: quotes[0], live, open }}>{children}</MarketContext.Provider>;
}
