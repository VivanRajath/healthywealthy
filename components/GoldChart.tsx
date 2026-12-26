"use client";

import { useEffect, useRef, useState } from "react";

/*
  TradingView's free Advanced Chart widget: gold (XAUUSD, the same symbol as
  https://in.tradingview.com/symbols/XAUUSD/) by default, with Bitcoin and Ethereum one tap away.
  TradingView's script adds the chart in an iframe; the site's Content-Security-Policy
  (public/_headers) allows its two hosts. The script loads only when the chart is near the
  screen, so it does not slow the page.
*/
const SYMBOLS = [
  { id: "FX_IDC:XAUUSD", label: "Gold", sub: "XAUUSD", page: "https://in.tradingview.com/symbols/XAUUSD/" },
  { id: "BITSTAMP:BTCUSD", label: "Bitcoin", sub: "BTCUSD", page: "https://in.tradingview.com/symbols/BTCUSD/" },
  { id: "BITSTAMP:ETHUSD", label: "Ethereum", sub: "ETHUSD", page: "https://in.tradingview.com/symbols/ETHUSD/" },
];

const config = (symbol: string) => ({
  autosize: true,
  symbol,
  interval: "60",
  timezone: "Asia/Kolkata",
  theme: "dark",
  style: "1",
  locale: "en",
  backgroundColor: "rgba(10, 10, 12, 1)",
  gridColor: "rgba(255, 255, 255, 0.05)",
  allow_symbol_change: false,
  hide_side_toolbar: true,
  calendar: false,
  support_host: "https://www.tradingview.com",
});

export function GoldChart() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [sym, setSym] = useState(SYMBOLS[0]);

  // Wait until the chart is close to the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // (Re)build the widget for the chosen symbol.
  useEffect(() => {
    const el = box.current;
    if (!el || !near) return;
    el.innerHTML = '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>';
    const s = document.createElement("script");
    s.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    s.async = true;
    s.type = "text/javascript";
    s.textContent = JSON.stringify(config(sym.id));
    el.appendChild(s);
  }, [near, sym]);

  return (
    <div className="gold">
      <div className="gold__tabs" role="tablist" aria-label="Chart">
        {SYMBOLS.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === sym.id} className={x.id === sym.id ? "is-active" : ""} onClick={() => setSym(x)}>
            {x.label} <small>{x.sub}</small>
          </button>
        ))}
      </div>
      {/* TradingView sets its own box to 100% height, so the height lives on this wrapper. */}
      <div className="gold__chart">
        <div className="tradingview-widget-container" ref={box} style={{ height: "100%", width: "100%" }} />
      </div>
      <p className="gold__credit">
        <a href={sym.page} target="_blank" rel="noopener noreferrer">
          {sym.sub} chart by TradingView
        </a>
      </p>
    </div>
  );
}
