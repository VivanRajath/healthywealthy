import { ArrowUpRight, Footprints, HeartPulse, Wallet, Users, ShieldCheck, Landmark, HandCoins, Ban } from "lucide-react";
import { Orb } from "./SButton";
import { ActiveClassCount } from "./ClassWhen";
import { img, riskLine } from "@/lib/content";

/*
  About us. Facts come from the brief (free daily session, copy-trading into the member's
  own account, 50% profit share, trading institute separate). The story is kept general:
  replace it with the founders' own words when the client sends them.
*/

const beliefs = [
  {
    icon: Footprints,
    title: "Small steps, every day",
    text: "Be 1% better than yesterday. No crash plans and no all-or-nothing weeks.",
  },
  {
    icon: HeartPulse,
    title: "Health first, and free",
    text: "The live morning session costs nothing. A real coach, the same time and the same link every day.",
  },
  {
    icon: Wallet,
    title: "Your money stays yours",
    text: "Copy-trading runs in your own trading account. We never hold your funds, and you can withdraw any time.",
  },
  {
    icon: Users,
    title: "Better together",
    text: "Everyone starts the day in the same live session, from anywhere in India. Streaks and a monthly challenge keep everyone going.",
  },
];

const nots = [
  { icon: Landmark, title: "Not your broker", text: "Your account stays with your own broker. We do not hold or move your money." },
  { icon: Ban, title: "No guaranteed returns", text: "Profit targets are goals. Some days and months end in a loss." },
  { icon: HandCoins, title: "No hidden fees", text: "No joining fee and no subscription. A 50% share of profit on copied trades, nothing else." },
  { icon: ShieldCheck, title: "Not the trading institute", text: "The trading institute is a separate entity and is not part of this programme." },
];

const figs = [
  { k: "Live every morning", v: "5:30", s: "am" },
  { k: "Joining fee", v: "₹0" },
  { k: "Live classes", v: <ActiveClassCount /> },
  { k: "Profit share", v: "50", s: "%" },
];

export function AboutPage() {
  return (
    <div className="pg">
      <div className="wrap">
        {/* Opening: the story beside one photo, with the key numbers underneath. */}
        <header className="pg__intro">
          <div className="pg__intro-text">
            <p className="eyebrow">About us</p>
            <h1 className="pg__title">
              <span>A club for</span> getting 1% better, every day.
            </h1>
            <p className="pg__lede">
              1% Daily Healthy Wealthy is one club with two sides. Every morning we move together in a free live session, and members who want to
              can copy the master account&apos;s trades into their own trading account.
            </p>
            <dl className="pg__figs">
              {figs.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>
                    {f.v}
                    {f.s && <small>{f.s}</small>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <figure className="pg__shot">
            <img src={img("1544367567-0f2fcb009e0b", 900)} alt="A person holding a low lunge on a mat at sunrise" />
            <figcaption>
              <span>05:30 IST</span> Every morning, together
            </figcaption>
          </figure>
        </header>

        <section className="pg__sec" aria-labelledby="believe">
          <div className="pg__sec-head">
            <div>
              <p className="eyebrow">What we believe</p>
              <h2 className="h2" id="believe">
                Four ideas behind the club.
              </h2>
            </div>
          </div>
          <ul className="pg__grid pg__grid--4">
            {beliefs.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <span className="pg__num">{String(i + 1).padStart(2, "0")}</span>
                <span className="pg__icon" aria-hidden>
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="pg__sec" aria-labelledby="sides">
          <div className="pg__sec-head">
            <div>
              <p className="eyebrow">Two sides</p>
              <h2 className="h2" id="sides">
                One habit for your body, one for your money.
              </h2>
            </div>
            <p>Join one side or both. Each takes a few minutes a day.</p>
          </div>
          <div className="pg__pair">
            <a className="pg__side-tile" href="/services#health">
              <img src={img("1588286840104-8957b019727f", 1000)} alt="A group holding a warrior pose together in a studio" loading="lazy" />
              <span>01 / Health</span>
              <h3>Move every morning</h3>
              <p>Free live yoga and meditation on Google Meet from 5:30 am, a short session for the mind and a 30 day challenge.</p>
              <em>
                Health services <ArrowUpRight size={16} aria-hidden />
              </em>
            </a>
            <a className="pg__side-tile" href="/services#wealth">
              <img src={img("1460925895917-afdab827c52f", 1000)} alt="A laptop showing charts and analytics" loading="lazy" />
              <span>02 / Wealth</span>
              <h3>Copy-trading, in your account</h3>
              <p>Master trades copied into your own trading account, sized to your balance, for a 50% share of profit.</p>
              <em>
                Wealth services <ArrowUpRight size={16} aria-hidden />
              </em>
            </a>
          </div>
        </section>

        <section className="pg__sec" aria-labelledby="nots">
          <div className="pg__sec-head">
            <div>
              <p className="eyebrow">Plainly</p>
              <h2 className="h2" id="nots">
                What we are not.
              </h2>
            </div>
          </div>
          <ul className="pg__grid pg__grid--4">
            {nots.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="pg__icon" aria-hidden>
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <p className="pg__note">
            <ShieldCheck size={16} aria-hidden />
            {riskLine}
          </p>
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
