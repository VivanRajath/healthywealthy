"use client";

import { useEffect, useRef } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { useMarket } from "./MarketProvider";
import { fmt, pct, type Quote } from "@/lib/market";

/* Price that flashes green or red when it moves. */
export function Tick({ q, decimals, className = "" }: { q: Quote; decimals?: number; className?: string }) {
  const prev = useRef(q.price);
  const dir = q.price > prev.current ? "up" : q.price < prev.current ? "down" : "";
  useEffect(() => {
    prev.current = q.price;
  }, [q.price]);
  return (
    <span className={`tick ${dir ? `tick--${dir}` : ""} ${className}`}>
      {fmt(q.price, decimals)}
    </span>
  );
}

export function Change({ q, showIcon = true }: { q: Quote; showIcon?: boolean }) {
  const c = pct(q);
  const up = c >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`chg ${up ? "is-up" : "is-down"}`}>
      {showIcon && <Icon size={13} strokeWidth={2} aria-hidden />}
      {up ? "+" : ""}
      {c.toFixed(2)}%
    </span>
  );
}

export function TickerTape() {
  // Gold and crypto in US dollars. Crypto never closes, so the tape reads as live once prices load.
  const { quotes: items, live } = useMarket();

  return (
    <div className="tape" aria-label="Gold and crypto prices in US dollars">
      <span className="tape__status">
        <span className="pulse" aria-hidden />
        {live ? "Live" : "Gold, crypto"}
      </span>
      <div className="tape__viewport">
        <div className="tape__track">
          {[0, 1].map((copy) =>
            items.map((q) => (
              <span className="tape__item" key={`${copy}-${q.sym}`} aria-hidden={copy === 1}>
                <span className="tape__sym">{q.sym}</span>
                {/* Prices show only once real ones have loaded, never sample numbers. */}
                {live && <Tick q={q} />}
                {live && <Change q={q} />}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
