"use client";

import { useEffect, useRef, useState } from "react";
import { Target, Video, Copy, KeyRound, Flame, Users, Check, Activity, Percent } from "lucide-react";
import { useMode } from "./ModeProvider";
import { SButton } from "./SButton";
import { img, riskLine, type Mode } from "@/lib/content";
import { clamp, easeInOut, prefersReduced } from "@/lib/fx";

/*
  Inside the habit, as a photo index.

  1. A heading over a row of four portrait photos.
  2. Scrolling closes the gaps and slides the photos behind the first, leaving one
     sticky portrait frame (corner dots, a dashed centre line, a "00 / 06" caption).
  3. A dark panel rises behind the parts of the chosen side (Health or Wealth, from the
     site-wide switch).
     A sticky index on the left, one article per part on the right.
  4. Each part's photo wipes up from the bottom of the frame as its article arrives.
*/

type Part = {
  icon: typeof Target;
  tag: string;
  title: string;
  lead: string;
  text: string;
  points: string[];
  src: string;
  alt: string;
  risk?: boolean;
};

const health: Part[] = [
  {
    icon: Target,
    tag: "Mindset",
    title: "The 1% habit",
    lead: "One small step a day.",
    text: "Be 1% better than yesterday. No crash plans, no all-or-nothing weeks. Just a little more than yesterday, built to last.",
    points: ["One small step a day", "Built to last"],
    src: img("1506905925346-21bda4d32df4", 900),
    alt: "Mountain peaks rising above a sea of clouds at dawn",
  },
  {
    icon: Video,
    tag: "Movement",
    title: "Live morning sessions",
    lead: "Free, every morning.",
    text: "Yoga and exercise on Google Meet with a real coach, at the same time and on the same link every day.",
    points: ["30 to 60 minutes", "Same link every day"],
    src: img("1588286840104-8957b019727f", 900),
    alt: "A group holding a warrior pose together in a studio",
  },
  {
    icon: Flame,
    tag: "Rhythm",
    title: "The 30 day challenge",
    lead: "Show up, top the board.",
    text: "A monthly theme, daily streaks and a leaderboard. The most consistent members win the month.",
    points: ["Streaks and rankings", "Monthly winners"],
    src: img("1517130038641-a774d04afb3c", 900),
    alt: "A group training together with resistance bands",
  },
  {
    icon: Users,
    tag: "Together",
    title: "The community",
    lead: "Hundreds of members, every morning.",
    text: "Members across India join the same session before the day starts. Families join together from different cities.",
    points: ["Members across India", "Families join together"],
    src: img("1545205597-3d9d02c29597", 900),
    alt: "Friends sitting together and laughing outdoors",
  },
];

const wealth: Part[] = [
  {
    icon: Copy,
    tag: "Growth",
    title: "Copy-trading",
    lead: "Master trades, in your own account.",
    text: "Link your trading account. Every master account trade copies into it automatically, sized to your balance.",
    points: ["Sized to your balance", "Every trade visible"],
    src: img("1559526324-4b87b5e36e44", 900),
    alt: "A laptop showing a trading dashboard on a desk",
    risk: true,
  },
  {
    icon: KeyRound,
    tag: "Control",
    title: "You stay in control",
    lead: "Your money never leaves your account.",
    text: "Withdraw any time from your own broker. Change your password and copying stops at once.",
    points: ["Withdraw any time", "Change password to stop"],
    src: img("1612010167108-3e6b327405f0", 900),
    alt: "A laptop showing a price chart",
  },
  {
    icon: Activity,
    tag: "Markets",
    title: "Live gold and crypto",
    lead: "Watch the markets with us.",
    text: "Live TradingView charts for gold (XAUUSD), Bitcoin and Ethereum, gold and crypto prices across the site, and a plain-words gold guide.",
    points: ["Gold and crypto charts", "Live prices in the menu"],
    src: img("1535320903710-d993d3d77d29", 900),
    alt: "Candlestick charts on a trading screen",
  },
  {
    icon: Percent,
    tag: "Fees",
    title: "One simple fee",
    lead: "Paid only when there is profit.",
    text: "No joining fee and no monthly fee. The club keeps 50% of the profit on copied trades, and nothing when there is no profit.",
    points: ["No joining fee", "50% of profit, nothing else"],
    src: img("1554224155-6726b3ff858f", 900),
    alt: "Papers, a calculator and a pen on a desk",
  },
];

// Each side of the club gets its own heading, intro line, opening photo and four parts.
const sides: Record<
  Mode,
  {
    tone: "dark" | "light";
    title: [string, string];
    lede: string;
    cover: { src: string; alt: string };
    parts: Part[];
  }
> = {
  health: {
    tone: "dark",
    title: ["Four parts.", "One daily habit for your body."],
    lede: "Move every morning with a real coach, keep your streak and show up with the community. A few minutes a day.",
    cover: {
      src: img("1447452001602-7090c7ab2db3", 900),
      alt: "A person holding a tree pose on a ridge against the morning sun",
    },
    parts: health,
  },
  wealth: {
    tone: "dark",
    title: ["Four parts.", "One daily habit for your money."],
    lede: "Copy the master trades into your own account, keep full control and follow the market live. A few minutes a day.",
    cover: {
      src: img("1460925895917-afdab827c52f", 900),
      alt: "A laptop showing charts and analytics",
    },
    parts: wealth,
  },
};

const num = (i: number) => String(i).padStart(2, "0");
const portrait = (src: string) => src.replace("&q=80", "&h=1500&q=75");

export function Services() {
  const { mode } = useMode();
  const side = sides[mode];
  const parts = side.parts;
  const groups = [{ name: mode === "health" ? "Health" : "Wealth", tone: side.tone, parts }];
  const cover = side.cover;
  const sec = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const [zone, setZone] = useState<"light" | "dark">("light");

  useEffect(() => {
    const s = sec.current!,
      b = body.current!,
      st = stage.current!;
    const reduce = prefersReduced();
    const cards = [...st.querySelectorAll<HTMLElement>(".ix__card")];
    const shots = [...st.querySelectorAll<HTMLElement>(".ix__shot")];
    const arts = [...b.querySelectorAll<HTMLElement>(".ix__part")];
    const zones = [...b.querySelectorAll<HTMLElement>(".ix__group")];
    let ticking = false;
    let lastActive = -2;
    let lastZone = "";

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const intro = b.querySelector<HTMLElement>(".ix__spacer")!;
      const ir = intro.getBoundingClientRect();
      const sr = st.getBoundingClientRect();

      // 1-2: the row of photos closes up and slides behind the first.
      const t = reduce ? 1 : clamp((sr.top - ir.top) / Math.max(1, ir.height - sr.height * 0.2), 0, 1);
      const close = easeInOut(clamp(t / 0.3, 0, 1));
      const stack = easeInOut(clamp((t - 0.32) / 0.36, 0, 1));
      const w = sr.width;
      const gap = parseFloat(getComputedStyle(st).getPropertyValue("--gap")) || 16;
      cards.forEach((c, k) => {
        const i = k + 1;
        const x = i * (w + gap) - i * gap * close - i * w * stack;
        c.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        c.style.opacity = stack > 0.98 ? "0" : "1";
      });
      s.style.setProperty("--intro", t.toFixed(3));

      // 4: each photo wipes up from the bottom as its article comes up the screen.
      let cur = -1;
      arts.forEach((a, i) => {
        const r = a.getBoundingClientRect();
        const p = reduce ? (r.top < vh * 0.6 ? 1 : 0) : clamp((vh * 0.92 - r.top) / (vh * 0.42), 0, 1);
        const shot = shots[i];
        if (shot) {
          shot.style.clipPath = `inset(${((1 - p) * 100).toFixed(2)}% 0 0 0)`;
          shot.style.setProperty("--s", (1.12 - 0.12 * p).toFixed(3));
        }
        if (r.top < vh * 0.55) cur = i;
      });
      if (cur !== lastActive) {
        lastActive = cur;
        setActive(cur);
      }

      // 3: whichever background sits under the index and frame decides their colours.
      const probe = sr.top + sr.height * 0.25;
      const z = zones.find((g) => {
        const r = g.getBoundingClientRect();
        return r.top <= probe && r.bottom > probe;
      });
      const next = z ? (z.dataset.tone as "light" | "dark") : "light";
      if (next !== lastZone) {
        lastZone = next;
        setZone(next);
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // The parts change with the side, so the scroll wiring is rebuilt for the new elements.
  }, [mode]);

  const pick = (i: number) => {
    const el = body.current?.querySelectorAll<HTMLElement>(".ix__part")[i];
    if (el)
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3,
        behavior: "smooth",
      });
  };

  const caption = active < 0 ? "Healthy Wealthy" : parts[active].title;
  let n = 0;

  return (
    <section className={`ix is-${zone}`} id="inside" ref={sec}>
      <div className="wrap">
        <div className="ix__head">
          <p className="eyebrow">Inside the habit</p>
          <h2 className="ix__title">
            <span>{side.title[0]}</span> {side.title[1]}
          </h2>
        </div>

        <div className="ix__body" ref={body}>
          {/* Left: the intro line, then the sticky index. */}
          <aside className="ix__left">
            <p className="ix__lede">{side.lede}</p>
            <div className="ix__navwrap">
              <nav className="ix__index" aria-label="Parts of the habit">
                {groups.map((g) => (
                  <div key={g.name}>
                    <span className="ix__group-name">{g.name}</span>
                    {g.parts.map((p) => {
                      const i = n++;
                      return (
                        <button key={p.title} className={i === active ? "is-active" : ""} onClick={() => pick(i)}>
                          <span>{p.title}</span>
                          <span>{num(i + 1)}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>
          </aside>

          {/* Middle: the sticky frame, with the row of photos that folds into it. */}
          <div className="ix__media">
            <span className="ix__rule" aria-hidden />
            <div className="ix__stage" ref={stage}>
              {parts.slice(0, 3).map((p) => (
                <div className="ix__card" key={p.title} aria-hidden>
                  <img src={portrait(p.src)} alt="" loading="lazy" decoding="async" />
                </div>
              ))}
              <div className="ix__frame">
                <img className="ix__cover" src={portrait(cover.src)} alt={cover.alt} loading="lazy" decoding="async" />
                {parts.map((p) => (
                  <div className="ix__shot" key={p.title}>
                    <img src={portrait(p.src)} alt={p.alt} loading="lazy" decoding="async" />
                  </div>
                ))}
              </div>
              <i className="ix__dot is-tl" aria-hidden />
              <i className="ix__dot is-tr" aria-hidden />
              <i className="ix__dot is-bl" aria-hidden />
              <i className="ix__dot is-br" aria-hidden />
              <p className="ix__caption" aria-live="polite">
                <span>
                  {num(active + 1)} / {num(parts.length)}
                </span>
                {caption}
              </p>
            </div>
          </div>

          {/* Right: room for the intro, then one article per part on its group's background. */}
          <div className="ix__content">
            <div className="ix__spacer" aria-hidden />
            {groups.map((g, gi) => {
              const start = groups.slice(0, gi).reduce((a, x) => a + x.parts.length, 0);
              return (
                <div className={`ix__group is-${g.tone}`} data-tone={g.tone} key={g.name}>
                  <p className="ix__group-label">{g.name}</p>
                  {g.parts.map((p, k) => {
                    const i = start + k;
                    const Icon = p.icon;
                    return (
                      <article key={p.title} className={`ix__part${i === active ? " is-active" : ""}`}>
                        <div className="ix__part-head">
                          <span className="ix__num">{num(i + 1)}</span>
                          <span className="ix__icon" aria-hidden>
                            <Icon size={20} strokeWidth={1.6} />
                          </span>
                        </div>
                        <h3>{p.title}</h3>
                        <p className="ix__sub">
                          {p.tag}. {p.lead}
                        </p>
                        <p className="ix__text">{p.text}</p>
                        <ul className="ix__points">
                          {p.points.map((pt) => (
                            <li key={pt}>
                              <Check size={13} aria-hidden />
                              {pt}
                            </li>
                          ))}
                        </ul>
                        {p.risk && <p className="ix__risk">{riskLine}</p>}
                        {i === parts.length - 1 && (
                          <SButton href="#join" variant="dark">
                            Start today
                          </SButton>
                        )}
                      </article>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
