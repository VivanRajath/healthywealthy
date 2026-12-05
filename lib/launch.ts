"use client";

import { useEffect, useState } from "react";

/*
  The club launches on 6 December 2026. Day 1 is that day, counted in India time,
  so "Day N" ticks over at midnight IST for every visitor wherever they are.
*/
export const LAUNCH = Date.UTC(2026, 11, 6) - 5.5 * 3600 * 1000; // 6 Dec 2026, 00:00 IST
const DAY = 86400000;

/** Club day for a moment in time: 1 on launch day, 0 before it. */
export function clubDay(now = Date.now()) {
  return now < LAUNCH ? 0 : Math.floor((now - LAUNCH) / DAY) + 1;
}

/** Day of the current 30 day challenge (1 to 30), 0 before launch. */
export const challengeDay = (d: number) => (d < 1 ? 0 : ((d - 1) % 30) + 1);

/** The club day, worked out in the browser (the page itself is built ahead of time). */
export function useClubDay() {
  const [d, setD] = useState(1);
  useEffect(() => {
    const tick = () => setD(clubDay());
    tick();
    const id = window.setInterval(tick, 60000);
    return () => window.clearInterval(id);
  }, []);
  return d;
}
