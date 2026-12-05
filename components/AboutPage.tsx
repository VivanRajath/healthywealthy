import { ArrowUpRight, Footprints, HeartPulse, Wallet, Users, ShieldCheck, Landmark, HandCoins, Ban } from "lucide-react";
import { Orb } from "./SButton";
import { img, srcset, riskLine } from "@/lib/content";

/*
  About us. Facts come from the brief (free daily session, copy-trading into the member's
  own account, 50% profit share, trading institute separate). The story is kept general:
  replace it with the founders' own words when the client sends them.
*/

const beliefs = [
  {
    icon: Footprints,
    title: "Small steps, every day",
    text: "Be 1% better than yesterday. No crash plans and no all-or-nothing weeks. A little more than yesterday, built to last.",
  },
  {
    icon: HeartPulse,
    title: "Health comes first, and it is free",
    text: "The live morning session costs nothing. A real coach, the same time and the same link every day, so showing up is easy.",
  },
  {
    icon: Wallet,
    title: "Your money stays yours",
    text: "Copy-trading runs in your own trading account. We never hold your funds, you can withdraw any time, and a password change stops copying.",
  },
  {
    icon: Users,
    title: "Better together",
    text: "Members across India start the day in the same session. Streaks, a monthly challenge and a leaderboard keep everyone showing up.",
  },
];

const nots = [
  { icon: Landmark, title: "Not your broker", text: "Your account stays with your own broker. We do not hold or move your money." },
  { icon: Ban, title: "No guaranteed returns", text: "Profit targets are goals. Some days and months end in a loss." },
  { icon: HandCoins, title: "No hidden fees", text: "No joining fee and no subscription. A 50% share of profit on copied trades, nothing else." },
  { icon: ShieldCheck, title: "Not the trading institute", text: "The trading institute is a separate entity and is not part of this programme." },
];

export function AboutPage() {
  return (
    <div className="pg">
      <div className="wrap">
        <header className="pg__head">
          <div>
            <p className="eyebrow">About us</p>
            <h1 className="pg__title">
              <span>A club for</span> getting 1% better, every day.
            </h1>
          </div>
          <p className="pg__lede">
            1% Daily Healthy Wealthy is one club with two sides. Every morning we move together in a free live session, and members who want to can
            copy the master account&apos;s trades into their own trading account. Small, steady steps for your body and your money.
          </p>
        </header>

        <figure className="pg__photo">
          <img
            src={img("1447452001602-7090c7ab2db3")}
            srcSet={srcset(img("1447452001602-7090c7ab2db3"))}
            sizes="100vw"
            alt="A person holding a tree pose on a ridge against the morning sun"
          />
          <figcaption>
            <span>05:30 IST</span> Every morning, together
          </figcaption>
        </figure>

        <section className="pg__block" aria-labelledby="believe">
          <div className="pg__side">
            <p className="eyebrow">What we believe</p>
            <h2 className="h2" id="believe">
              Four ideas behind the club.
            </h2>
          </div>
          <ol className="pg__rows">
            {beliefs.map((b, i) => {
              const Icon = b.icon;
              return (
                <li className="pg__row" key={b.title}>
                  <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="pg__icon" aria-hidden>
                    <Icon size={20} strokeWidth={1.6} />
                  </span>
                  <div>
                    <h3>{b.title}</h3>
                    <p>{b.text}</p>
                  </div>
                  <span />
                </li>
              );
            })}
          </ol>
        </section>

        <section className="pg__block" aria-labelledby="sides">
          <div className="pg__side">
            <p className="eyebrow">Two sides</p>
            <h2 className="h2" id="sides">
              One habit for your body, one for your money.
            </h2>
            <p>Join one side or both. Each takes a few minutes a day.</p>
          </div>
          <div className="pg__pair">
            <a className="pg__sidecard" href="/services#health">
              <img src={img("1588286840104-8957b019727f", 1200)} alt="A group holding a warrior pose together in a studio" loading="lazy" />
              <span>01 / Health</span>
              <h3>Move every morning</h3>
              <p>Free live yoga and exercise on Google Meet at 5:30 am, six classes and a 30 day challenge.</p>
              <em>
                Health services <ArrowUpRight size={16} aria-hidden />
              </em>
            </a>
            <a className="pg__sidecard" href="/services#wealth">
              <img src={img("1460925895917-afdab827c52f", 1200)} alt="A laptop showing charts and analytics" loading="lazy" />
              <span>02 / Wealth</span>
              <h3>Copy-trading, in your account</h3>
              <p>Master trades copied into your own trading account, sized to your balance, for a 50% share of profit.</p>
              <em>
                Wealth services <ArrowUpRight size={16} aria-hidden />
              </em>
            </a>
          </div>
        </section>

        <dl className="pg__figs">
          <div>
            <dt>Live every morning</dt>
            <dd>
              5:30<small>am</small>
            </dd>
          </div>
          <div>
            <dt>Joining fee</dt>
            <dd>₹0</dd>
          </div>
          <div>
            <dt>Live classes</dt>
            <dd>6</dd>
          </div>
          <div>
            <dt>Profit share</dt>
            <dd>
              50<small>% of profit</small>
            </dd>
          </div>
        </dl>

        <section className="pg__block" aria-labelledby="nots">
          <div className="pg__side">
            <p className="eyebrow">Plainly</p>
            <h2 className="h2" id="nots">
              What we are not.
            </h2>
          </div>
          <div>
            <ul className="pg__rows">
              {nots.map((b, i) => {
                const Icon = b.icon;
                return (
                  <li className="pg__row" key={b.title}>
                    <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3>{b.title}</h3>
                      <p>{b.text}</p>
                    </div>
                    <span />
                  </li>
                );
              })}
            </ul>
            <p className="pg__note">
              <ShieldCheck size={16} aria-hidden />
              {riskLine}
            </p>
          </div>
        </section>

        <div className="pg__end">
          <div>
            <h2>Start your first 1% tomorrow morning.</h2>
            <p>Free to join. We reply within one working day.</p>
          </div>
          <div className="btn-row">
            <a className="btn btn--orb" href="/#join">
              Join the club <Orb />
            </a>
            <a className="btn btn--ghost" href="/services">
              See our services
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
