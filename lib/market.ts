/*
  Market data: gold and crypto only, all in US dollars. Live quotes come from /api/quotes
  (worker/index.js). The prices below are never shown: the page waits for real ones
  (useMarket().live) before showing any price.
*/

export type Quote = {
  sym: string;
  name: string;
  price: number;
  prevClose: number;
  kind: "gold" | "crypto";
  // Today's intraday closes, when live data has loaded.
  spark?: number[];
};

export const initialQuotes: Quote[] = [
  { sym: "GOLD", name: "Gold, COMEX futures", price: 3646.7, prevClose: 3640.2, kind: "gold" },
  { sym: "BTC", name: "Bitcoin", price: 49099, prevClose: 49857.88, kind: "crypto" },
  { sym: "ETH", name: "Ethereum", price: 1566.23, prevClose: 1587.89, kind: "crypto" },
  { sym: "SOL", name: "Solana", price: 59.91, prevClose: 61.36, kind: "crypto" },
  { sym: "XRP", name: "XRP", price: 0.8046, prevClose: 0.8189, kind: "crypto" },
  { sym: "BNB", name: "BNB", price: 463.88, prevClose: 467.64, kind: "crypto" },
  { sym: "DOGE", name: "Dogecoin", price: 0.04924, prevClose: 0.0503, kind: "crypto" },
];

/* Decimals that suit the price: 2 normally, 4 for coins under a dollar. */
export const places = (v: number) => (Math.abs(v) < 1 ? 4 : 2);

/* US dollar prices, grouped the international way (49,099.00). */
export const fmt = (v: number, d = places(v)) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

export const pct = (q: Quote) => ((q.price - q.prevClose) / q.prevClose) * 100;
