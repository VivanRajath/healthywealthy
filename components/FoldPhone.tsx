"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { clamp, debounce, easeInOut, easeOut, prefersReduced } from "@/lib/fx";
import type { Mode } from "@/lib/content";
import { useMode } from "./ModeProvider";

/*
  The phone: pinned for four screens.
  1. It rises and turns, showing the 6:30 lock screen.
  2. The notification is tapped and the club's site opens in the browser.
  3. The phone turns sideways and the screen becomes a video, then grows to fill the view.
  Everything moves through CSS custom properties set once per frame.

  Health and Wealth each have their own story and clip (see `story`), following the site-wide switch.
  Placeholder videos: Mixkit free licence. Swap them for the client's own clips
  (put them in /public/media and use "/media/name.mp4").
*/

type Note = {
  icon: string;
  mint?: boolean;
  title: string;
  when: string;
  text: string;
};

// Each side has its own morning: lock screen, notifications, the site it opens and the clip.
const story: Record<
  Mode,
  {
    lines: string[];
    time: string;
    notes: Note[];
    live: string;
    video: { src: string; poster: string; label: string };
  }
> = {
  health: {
    lines: ["It starts at 6:30 every morning.", "Tap, and the club opens.", "Turn it sideways. This is a morning with us."],
    time: "6:30",
    notes: [
      {
        icon: "1%",
        title: "Healthy Wealthy",
        when: "now",
        text: "Morning session is live. Tap to open.",
      },
      {
        icon: "14",
        title: "30 day challenge",
        when: "6:25",
        text: "Day 14. Keep your streak going.",
      },
    ],
    live: "Live now: yoga and breathwork",
    video: {
      src: "https://assets.mixkit.co/videos/4420/4420-720.mp4",
      poster: "https://assets.mixkit.co/videos/4420/4420-thumb-720-0.jpg",
      label: "A morning yoga session at sunrise",
    },
  },
  wealth: {
    lines: ["It starts at 9:15 when the market opens.", "Tap, and the club opens.", "Turn it sideways. This is how copying works."],
    time: "9:15",
    notes: [
      {
        icon: "₹",
        mint: true,
        title: "Copy-trading",
        when: "now",
        text: "Master trade mirrored into your account. Tap to open.",
      },
      {
        icon: "N",
        mint: true,
        title: "Markets",
        when: "9:15",
        text: "NSE and BSE are open.",
      },
    ],
    live: "Markets open: NIFTY 50 live",
    video: {
      src: "https://assets.mixkit.co/videos/45707/45707-720.mp4",
      poster: "https://assets.mixkit.co/videos/45707/45707-thumb-720-0.jpg",
      label: "An investor scrolling through an investment app on a tablet",
    },
  },
};

export function FoldPhone() {
  const { mode } = useMode();
  const st0 = story[mode];
  const lines = st0.lines;
  const video = st0.video;
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dev = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [line, setLine] = useState(0);
  const [muted, setMuted] = useState(true);
  const [today, setToday] = useState("Tuesday, 24 November");

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    );

    const s = sec.current!,
      st = stage.current!,
      d = dev.current!,
      v = vid.current!;
    const reduce = prefersReduced();
    const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
    let fit = 1,
      grow = 1,
      last = -1,
      ticking = false,
      li = -1,
      playing = false;

    const apply = (p: number) => {
      const enter = easeOut(seg(p, 0, 0.1));
      const turn = seg(p, 0.08, 0.3);
      const tap = seg(p, 0.3, 0.36);
      const site = easeInOut(seg(p, 0.34, 0.42));
      const load = easeOut(seg(p, 0.38, 0.5));
      const side = easeInOut(seg(p, 0.52, 0.72));
      const show = easeInOut(seg(p, 0.6, 0.72));
      const big = easeInOut(seg(p, 0.7, 0.92));
      const ds = d.style;
      ds.setProperty("--op", (0.15 + enter * 0.85).toFixed(3));
      ds.setProperty("--ty", ((1 - enter) * 90).toFixed(1) + "px");
      ds.setProperty("--rx", ((1 - enter) * 16 + Math.sin(turn * Math.PI) * 6).toFixed(2) + "deg");
      ds.setProperty("--ry", (Math.sin(turn * Math.PI * 2) * 30 * (1 - turn * 0.4)).toFixed(2) + "deg");
      ds.setProperty("--rz", (side * -90).toFixed(2) + "deg");
      // Wide screens grow the sideways phone after it turns; phones shrink it while it turns so it never runs off the edge.
      ds.setProperty("--sc", (1 + (grow >= 1 ? big : side) * (grow - 1)).toFixed(3));
      ds.setProperty("--tap", Math.sin(tap * Math.PI).toFixed(3));
      ds.setProperty("--site", site.toFixed(3));
      ds.setProperty("--load", load.toFixed(3));
      ds.setProperty("--vid", show.toFixed(3));
      st.style.setProperty("--floor", (0.6 * (1 - side * 0.8)).toFixed(3));

      const next = p < 0.3 ? 0 : p < 0.56 ? 1 : 2;
      if (next !== li) {
        li = next;
        setLine(next);
      }

      // The clip only plays while it is on screen in the phone.
      const want = !reduce && show > 0.5 && p < 0.999;
      if (want !== playing) {
        playing = want;
        if (want) v.play().catch(() => {});
        else v.pause();
      }
    };
    const update = () => {
      ticking = false;
      if (reduce) {
        apply(1);
        return;
      }
      const r = s.getBoundingClientRect();
      const total = s.offsetHeight - window.innerHeight;
      const p = total > 0 ? clamp(-r.top / total, 0, 1) : 1;
      // Past the section, or not reached yet: keep the video paused.
      const near = r.bottom > 0 && r.top < window.innerHeight;
      const q = near ? p : p >= 1 ? 1 : 0;
      if (Math.abs(q - last) < 0.0005) return;
      last = q;
      apply(q);
    };
    const measure = () => {
      const vw = window.innerWidth,
        vh = window.innerHeight;
      // Upright, the phone is 300 wide: size it by that, not by the room it needs sideways.
      fit = Math.min(1, (vw - 48) / 300, (vh - 230) / 640);
      st.style.setProperty("--fit", fit.toFixed(3));
      // Sideways the phone is 620 by 300: grow it until it fills the room between the caption and the bottom.
      const cap = s.querySelector<HTMLElement>(".fold__cap")!;
      const mid = st.offsetTop + st.offsetHeight / 2;
      const half = Math.min(mid - (cap.offsetTop + cap.offsetHeight) - 20, vh - mid - 24);
      grow = clamp(Math.min((vw * 0.92) / 620, (half * 2) / 300) / fit, 0.3, 2.4);
      last = -1;
      update();
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    const onResize = debounce(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
    // A new side means a new clip: start the wiring again so it plays and pauses correctly.
  }, [mode]);

  const toggleSound = () => {
    const v = vid.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  return (
    <section className="fold" id="app" aria-labelledby="fold-h" ref={sec}>
      <div className="fold__pin">
        <h2 className="fold__cap" id="fold-h">
          {lines.map((l, i) => (
            <span key={l} className={`fold__line${i === line ? " is-on" : ""}`}>
              {l}
            </span>
          ))}
        </h2>
        <div className="fold__stage" ref={stage}>
          <div className={`ph ph--${mode}`} ref={dev}>
            <div className="ph__screen">
              {/* 1. Lock screen */}
              <div className="scr scr--lock ph__lock">
                <div className="lock__sky" aria-hidden />
                <span className="lock__date">{today}</span>
                <b className="lock__time">{st0.time}</b>
                {st0.notes.map((n, i) => (
                  <div key={n.title} className={`lock__note${i === 0 ? " ph__tap" : ""}`}>
                    <span className={`lock__icon${n.mint ? " lock__icon--mint" : ""}`}>{n.icon}</span>
                    <div>
                      <b>
                        {n.title} <i>{n.when}</i>
                      </b>
                      <span>{n.text}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 2. The club's site, loading in the browser */}
              <div className="ph__site" aria-hidden>
                <div className="ph__bar">
                  <span>healthywealthy.club</span>
                  <i />
                </div>
                <div className="ph__page">
                  <span className="ph__logo">1%</span>
                  <p className="ph__eyebrow">Daily Healthy Wealthy</p>
                  <b className="ph__h">
                    1% better,
                    <br />
                    every day.
                  </b>
                  <div className="ph__pills">
                    <span className={mode === "health" ? "is-on" : ""}>Health</span>
                    <span className={mode === "wealth" ? "is-on" : ""}>Wealth</span>
                  </div>
                  <div className="ph__live">
                    <i />
                    {st0.live}
                  </div>
                </div>
              </div>

              {/* 3. Sideways: the video, turned back upright inside the turned phone */}
              <div className="ph__video">
                <video key={video.src} ref={vid} src={video.src} poster={video.poster} muted loop playsInline preload="none" aria-label={video.label} />
                <button type="button" className="ph__sound" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Mute"}>
                  {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  {muted ? "Sound on" : "Mute"}
                </button>
              </div>
            </div>
            <i className="ph__island" aria-hidden />
          </div>
          <i className="fold__floor" aria-hidden />
        </div>
      </div>
    </section>
  );
}
