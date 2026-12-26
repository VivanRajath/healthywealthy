"use client";

import { Info, ShieldCheck, BookOpen } from "lucide-react";
import { Reveal } from "./Motion";
import { Orb } from "./SButton";
import { GoldChart } from "./GoldChart";
import { content, riskLine } from "@/lib/content";

/*
  Wealth side of the home page: gold (XAUUSD) copy-trading. The words come from the club's
  XAUUSD document; the full guide is on /gold. The chart is TradingView's XAUUSD widget.
*/
export function Markets() {
  const steps = content.wealth.pillars;

  return (
    <section className="section section--wealth" id="wealth">
      <div className="wrap">
      <div className="markets__head">
        <div>
          <p className="eyebrow eyebrow--mint">Wealth, gold copy-trading</p>
          <h2 className="h2">
            Trade gold with a clearer
            <br />
            <span className="muted">understanding of XAUUSD.</span>
          </h2>
        </div>
        <Reveal delay={0.1} className="markets__intro">
          <p className="body">
            XAUUSD is gold priced in US dollars, one of the most closely watched instruments in world markets. Its price can respond to the US dollar, interest
            rate expectations, inflation data and global uncertainty.
          </p>
          <p className="body">
            Through copy-trading, selected trades from our strategy account may be repeated in your own linked trading account, according to the platform's
            settings and terms. Each account can get different prices and results.
          </p>
          <a className="markets__guide" href="/gold/">
            <BookOpen size={16} aria-hidden /> Read the gold trading guide
          </a>
        </Reveal>
      </div>

      <div className="wsteps">
        <ol className="steps">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <li className="step" key={s.title}>
                <span className="step__n">{i + 1}</span>
                <div>
                  <h3>
                    {s.title}
                    <Icon size={16} strokeWidth={1.8} aria-hidden />
                  </h3>
                  <p>
                    {s.line} {s.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="wsteps__side">
          <dl className="fees">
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
          <a className="btn btn--orb btn--mint" href="#join">
            Link your account <Orb />
          </a>
        </div>
      </div>

      <div className="markets__chart" id="markets">
        <GoldChart />
      </div>

      <div className="markets__notes">
        <p>
          <ShieldCheck size={16} aria-hidden />
          Your funds stay in your own trading account. Understand the product, platform, fees, settings and possible losses before you connect an account.
        </p>
        <p>
          <Info size={16} aria-hidden />
          {riskLine} XAUUSD on a trading platform may be a derivative and does not necessarily mean you own physical gold. No fixed or guaranteed return is
          promised.
        </p>
      </div>
      </div>
    </section>
  );
}
