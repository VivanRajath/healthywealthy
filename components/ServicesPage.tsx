import { ArrowUpRight, HeartPulse, Coins, Video, Flame, Users, Search, ChartCandlestick, ShieldCheck } from "lucide-react";
import { Orb } from "./SButton";
import { content, img, srcset, riskLine } from "@/lib/content";
import { classes } from "@/lib/classes";

/*
  Services: everything the club offers, Health first, then Wealth.
  Class rows link to the class pages; wealth steps come from the same content as the home page.
*/

const health = [
  {
    icon: Video,
    title: "Live morning session",
    text: "Yoga and exercise on Google Meet with a real coach. The same time and the same link every day, camera on or off.",
    tag: "Daily, 5:30 am",
  },
  {
    icon: Flame,
    title: "The 30 day challenge",
    text: "A monthly theme, daily streaks and a leaderboard. The most consistent members win the month.",
    tag: "Every month",
  },
  {
    icon: Users,
    title: "The community",
    text: "Members across India start the day in the same session. Families join together from different cities.",
    tag: "Free",
  },
];

const tools = [
  {
    icon: ChartCandlestick,
    title: "Live NSE and BSE prices",
    text: "NIFTY 50, SENSEX, bank and IT indices, the leading stocks and a sector heat map, updated through the trading day.",
    tag: "On the home page",
    href: "/#markets",
  },
  {
    icon: Search,
    title: "Stock lookup",
    text: "Search any NSE or BSE company by name or symbol and see its price, day range and 52 week range.",
    tag: "On the home page",
    href: "/#markets",
  },
];

export function ServicesPage() {
  return (
    <div className="pg">
      <div className="wrap">
        <header className="pg__head">
          <div>
            <p className="eyebrow">Services</p>
            <h1 className="pg__title">
              <span>Everything in the club,</span> in one place.
            </h1>
          </div>
          <div>
            <p className="pg__lede">Free live sessions and classes for your body. Copy-trading into your own account for your money. Join one side or both.</p>
            <nav className="pg__jump" aria-label="Jump to a side">
              <a href="#health">
                <HeartPulse size={16} aria-hidden />
                Health
              </a>
              <a href="#wealth">
                <Coins size={16} aria-hidden />
                Wealth
              </a>
            </nav>
          </div>
        </header>

        <figure className="pg__photo">
          <img
            src={img("1588286840104-8957b019727f")}
            srcSet={srcset(img("1588286840104-8957b019727f"))}
            sizes="100vw"
            alt="A group holding a warrior pose together in a studio"
          />
          <figcaption>
            <span>01 / Health</span> Live on Google Meet
          </figcaption>
        </figure>

        {/* ---------- Health ---------- */}
        <section className="pg__block" id="health" aria-labelledby="svc-health" data-mode="health">
          <div className="pg__side">
            <p className="eyebrow">Health</p>
            <h2 className="h2" id="svc-health">
              Move every morning, for free.
            </h2>
            <p>One live session a day is the whole commitment.</p>
            <a className="btn btn--orb" href="/#join">
              Join the session <Orb />
            </a>
          </div>
          <div>
            <ul className="pg__rows">
              {health.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li className="pg__row" key={s.title}>
                    <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                    </div>
                    <span className="pg__tag">{s.tag}</span>
                  </li>
                );
              })}
            </ul>

            <p className="eyebrow" style={{ marginTop: "calc(48px * var(--k))" }}>
              Live classes
            </p>
            <div className="pg__rows" style={{ marginTop: 16 }}>
              {classes.map((c, i) => {
                const Icon = c.benefits[0]?.icon ?? HeartPulse;
                return (
                  <a className="pg__row" key={c.slug} href={`/classes/${c.slug}`}>
                    <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3>{c.name}</h3>
                      <p>{c.tagline}</p>
                    </div>
                    <span className="pg__tag">
                      {c.facts.schedule}
                      <ArrowUpRight size={15} aria-hidden />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Wealth ---------- */}
        <section className="pg__block" id="wealth" aria-labelledby="svc-wealth" data-mode="wealth">
          <div className="pg__side">
            <p className="eyebrow">Wealth</p>
            <h2 className="h2" id="svc-wealth">
              Copy-trading, with you in control.
            </h2>
            <p>The master account&apos;s trades are copied into your own trading account. You keep the account and the money.</p>
            <a className="btn btn--orb" href="/#join">
              Ask about copy-trading <Orb />
            </a>
          </div>
          <div>
            <figure className="pg__photo" style={{ marginTop: 0, aspectRatio: "16 / 9" }}>
              <img src={img("1535320903710-d993d3d77d29", 1600)} alt="Candlestick charts on a trading screen" loading="lazy" />
              <figcaption>
                <span>02 / Wealth</span> In your own account
              </figcaption>
            </figure>
            <ol className="pg__rows" style={{ marginTop: "calc(28px * var(--k))" }}>
              {content.wealth.pillars.map((p, i) => {
                const Icon = p.icon;
                return (
                  <li className="pg__row" key={p.title}>
                    <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3>{p.title}</h3>
                      <p>
                        {p.line} {p.detail}
                      </p>
                    </div>
                    <span className="pg__tag">Step {i + 1}</span>
                  </li>
                );
              })}
            </ol>

            <dl className="pg__fees">
              <div>
                <dt>Joining fee</dt>
                <dd>₹0</dd>
              </div>
              <div>
                <dt>Profit share</dt>
                <dd>50%</dd>
              </div>
              <div>
                <dt>Other fees</dt>
                <dd>None</dd>
              </div>
            </dl>

            <p className="eyebrow" style={{ marginTop: "calc(48px * var(--k))" }}>
              Market tools
            </p>
            <div className="pg__rows" style={{ marginTop: 16 }}>
              {tools.map((t, i) => {
                const Icon = t.icon;
                return (
                  <a className="pg__row" key={t.title} href={t.href}>
                    <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3>{t.title}</h3>
                      <p>{t.text}</p>
                    </div>
                    <span className="pg__tag">
                      {t.tag}
                      <ArrowUpRight size={15} aria-hidden />
                    </span>
                  </a>
                );
              })}
            </div>

            <p className="pg__note">
              <ShieldCheck size={16} aria-hidden />
              {riskLine} The trading institute is a separate entity and is not part of this programme.
            </p>
          </div>
        </section>

        <div className="pg__end">
          <div>
            <h2>Pick a side, or both.</h2>
            <p>Free to join. We reply within one working day.</p>
          </div>
          <div className="btn-row">
            <a className="btn btn--orb" href="/#join">
              Join the club <Orb />
            </a>
            <a className="btn btn--ghost" href="/about">
              About us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
