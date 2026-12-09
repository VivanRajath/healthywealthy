"use client";

import { useEffect, useState } from "react";
import { DEFAULT_TIMETABLE, type Timetable } from "./sessions";

/*
  The live class timetable from /api/timetable (the admin's Google Sheet, via the Worker).
  One request is shared by every component on the page and refreshed every minute,
  and again when the visitor comes back to the tab, so sheet edits show up quickly.
  Until it arrives (and if it fails) the built-in timetable is used, so nothing jumps.
*/

type State = { t: Timetable; live: boolean };

let current: State = { t: DEFAULT_TIMETABLE, live: false };
let loading: Promise<void> | null = null;
let lastLoad = 0;
const listeners = new Set<(s: State) => void>();

function load() {
  if (loading || Date.now() - lastLoad < 45000) return loading;
  loading = fetch("/api/timetable", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((j: Timetable & { source?: string }) => {
      if (Array.isArray(j.classes) && j.classes.length) {
        current = { t: { classes: j.classes, slots: j.slots || [], cancellations: j.cancellations || [] }, live: j.source === "sheet" };
        listeners.forEach((f) => f(current));
      }
    })
    .catch(() => {})
    .finally(() => {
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
