"use client";

import { useEffect, useRef } from "react";

/*
  TradingView's free Advanced Chart widget, showing XAUUSD (gold in US dollars), the same
  symbol as https://in.tradingview.com/symbols/XAUUSD/. TradingView's script adds the chart
  in an iframe; the site's Content-Security-Policy (public/_headers) allows its two hosts.
  The script loads only when the chart is near the screen, so it does not slow the page.
*/
const config = {
  autosize: true,
  symbol: "FX_IDC:XAUUSD",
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
};

export function GoldChart() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const load = () => {
      if (el.querySelector("script")) return;
      const s = document.createElement("script");
      s.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
      s.async = true;
      s.type = "text/javascript";
      s.textContent = JSON.stringify(config);
      el.appendChild(s);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load();
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="gold">
      {/* TradingView sets its own box to 100% height, so the height lives on this wrapper. */}
      <div className="gold__chart">
        <div className="tradingview-widget-container" ref={box} style={{ height: "100%", width: "100%" }}>
          <div className="tradingview-widget-container__widget" style={{ height: "100%", width: "100%" }} />
        </div>
      </div>
      <p className="gold__credit">
        <a href="https://in.tradingview.com/symbols/XAUUSD/" target="_blank" rel="noopener noreferrer">
          XAUUSD chart by TradingView
        </a>
      </p>
    </div>
  );
}
