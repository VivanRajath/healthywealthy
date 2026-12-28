"use client";

import { useEffect, useState } from "react";
import { DEFAULT_TIMETABLE, type Timetable } from "./sessions";

/*
  The live class timetable from /api/timetable (the admin's Google Sheet, via the Worker).
  One request is shared by every component on the page and refreshed every minute,
  and again when the visitor comes back to the tab, so sheet edits show up quickly.
  Until it arrives the timetable is empty and "loaded" is false, so the page shows a quiet
  placeholder instead of made-up times.
*/

type State = { t: Timetable; live: boolean; loaded: boolean };

let current: State = { t: DEFAULT_TIMETABLE, live: false, loaded: false };
let loading: Promise<void> | null = null;
let lastLoad = 0;
const listeners = new Set<(s: State) => void>();

function load() {
  if (loading || Date.now() - lastLoad < 45000) return loading;
  loading = fetch("/api/timetable", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((j: Timetable & { source?: string }) => {
      // A fallback answer never replaces a real timetable already on the page.
      if (Array.isArray(j.classes) && !(j.source !== "sheet" && current.live)) current = { t: { classes: j.classes, slots: j.slots || [], cancellations: j.cancellations || [] }, live: j.source === "sheet", loaded: true };
    })
    .catch(() => {})
    .finally(() => {
      if (!current.loaded) current = { ...current, loaded: true };
      listeners.forEach((f) => f(current));
      lastLoad = Date.now();
      loading = null;
    });
  return loading;
}

/** The timetable, plus "now" ticking every 30 seconds so countdowns and "Live now" stay right. */
export function useTimetable() {
  const [state, setState] = useState<State>(current);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    listeners.add(setState);
    setState(current);
    load();
    const id = window.setInterval(() => {
      setNow(Date.now());
      load();
    }, 30000);
    const back = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", back);
    return () => {
      listeners.delete(setState);
      document.removeEventListener("visibilitychange", back);
      window.clearInterval(id);
    };
  }, []);
  return { ...state, now };
}
