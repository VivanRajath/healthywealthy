import { ArrowUpRight, HeartPulse, Coins, Video, Flame, Users, BookOpen, ChartCandlestick, ShieldCheck } from "lucide-react";
import { Orb } from "./SButton";
import { ClassWhen } from "./ClassWhen";
import { content, img, riskLine } from "@/lib/content";
import { classes } from "@/lib/classes";

/*
  Services: everything the club offers, Health first, then Wealth.
  Class tiles link to the class pages; wealth steps come from the same content as the home page.
*/

const health = [
  {
    icon: Video,
    title: "Live morning session",
    text: "Yoga at 5:30 and meditation at 6:00 on Google Meet with a real coach, then a session you pick at 6:15. Camera on or off.",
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
    text: "Everyone starts the day in the same live session, from anywhere in India. Bring your family along, from any city.",
    tag: "Free",
  },
];

const tools = [
  {
    icon: ChartCandlestick,
    href: "/#markets",
    title: "Live gold and crypto charts",
    text: "TradingView charts for gold (XAUUSD), Bitcoin and Ethereum on the Wealth side of the home page, and live prices in the menu.",
  },
  {
    icon: BookOpen,
    href: "/gold/",
    title: "Gold trading guide",
    text: "What XAUUSD is, how gold trading and copy-trading work, and the risks, in plain words.",
  },
];

const thumb = (url: string) => url.replace("w=2400", "w=700");

export function ServicesPage() {
  return (
    <div className="pg">
      <div className="wrap">
        <header className="pg__intro">
          <div className="pg__intro-text">
            <p className="eyebrow">Services</p>
            <h1 className="pg__title">
              <span>Everything in the club,</span> in one place.
            </h1>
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
          <figure className="pg__shot">
            <img src={img("1588286840104-8957b019727f", 900)} alt="A group holding a warrior pose together in a studio" />
            <figcaption>
              <span>01 / Health</span> Live on Google Meet
            </figcaption>
          </figure>
        </header>

        {/* ---------- Health ---------- */}
        <section className="pg__sec" id="health" aria-labelledby="svc-health" data-mode="health">
          <div className="pg__sec-head">
            <div>
              <p className="eyebrow">Health</p>
              <h2 className="h2" id="svc-health">
                Move every morning, for free.
              </h2>
            </div>
            <div>
              <p>One live session a day is the whole commitment.</p>
              <a className="btn btn--orb btn--sm" href="/#join">
                Join the session <Orb />
              </a>
            </div>
          </div>

          <ul className="pg__grid pg__grid--3">
            {health.map(({ icon: Icon, title, text, tag }) => (
              <li key={title}>
                <span className="pg__icon" aria-hidden>
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="pg__tag">{tag}</span>
              </li>
            ))}
          </ul>

          <h3 className="pg__sub">Live classes</h3>
          <ul className="pg__classes">
            {classes.map((c) => (
              <li key={c.slug}>
                <a href={`/classes/${c.slug}`}>
                  <span className="pg__classes-img">
                    <img src={thumb(c.hero)} alt={c.heroAlt} loading="lazy" />
                  </span>
                  <span className="pg__classes-name">
                    {c.name}
                    <ArrowUpRight size={16} aria-hidden />
                  </span>
                  <span className="pg__classes-when">
                    <ClassWhen slug={c.slug} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- Wealth ---------- */}
        <section className="pg__sec" id="wealth" aria-labelledby="svc-wealth" data-mode="wealth">
          <div className="pg__sec-head">
            <div>
              <p className="eyebrow">Wealth</p>
              <h2 className="h2" id="svc-wealth">
                Copy-trading, with you in control.
              </h2>
            </div>
            <div>
              <p>The master account&apos;s trades are copied into your own trading account. You keep the account and the money.</p>
              <a className="btn btn--orb btn--sm" href="/#join">
                Ask about copy-trading <Orb />
              </a>
            </div>
          </div>

          <ol className="pg__grid pg__grid--4">
            {content.wealth.pillars.map(({ icon: Icon, title, line }, i) => (
              <li key={title}>
                <span className="pg__num">Step {i + 1}</span>
                <span className="pg__icon" aria-hidden>
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <h3>{title}</h3>
                <p>{line}</p>
              </li>
            ))}
          </ol>

          <div className="pg__split">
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
            <ul className="pg__tools">
              {tools.map(({ icon: Icon, href, title, text }) => (
                <li key={title}>
                  <a href={href}>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <span>
                      <b>
                        {title}
                        <ArrowUpRight size={15} aria-hidden />
                      </b>
                      <small>{text}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <p className="pg__note">
            <ShieldCheck size={16} aria-hidden />
            {riskLine} The trading institute is a separate entity and is not part of this programme.
          </p>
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
