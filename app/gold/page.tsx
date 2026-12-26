import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { goldRisk } from "@/lib/content";

export const metadata: Metadata = {
  title: "XAUUSD gold trading and copy-trading guide | 1% Daily Healthy Wealthy",
  description:
    "What XAUUSD is, how gold trading and copy-trading work, what can make results differ, the risks, and the rules for Indian residents.",
};

/*
  Content from the club's "XAUUSD Gold & Copy Trading" document (26 December 2026).
  Left out on purpose, as they are notes for the business, not for visitors: the profit-share
  drafting note, the publication checklist and the reference notes.
*/
const sections: LegalSection[] = [
  {
    id: "what",
    title: "What is XAUUSD?",
    body: (
      <>
        <p>
          XAUUSD is a commonly used trading symbol for gold priced in US dollars. “XAU” represents one troy ounce of gold and “USD” represents the US dollar. The
          quote shows the US dollar price of the gold amount defined by the product specification. Gold is a precious metal, not a national currency, even
          though XAUUSD is often shown on forex-style trading platforms.
        </p>
        <p>
          When the quoted XAUUSD price rises, gold is becoming more expensive in US dollar terms. When it falls, gold is becoming less expensive. A platform may
          offer XAUUSD as a spot-metal product, a contract for difference (CFD) or another derivative. The symbol alone does not tell you whether you own
          physical gold or what settlement rights you have, so always check the provider’s contract specification.
        </p>
      </>
    ),
  },
  {
    id: "how",
    title: "How XAUUSD trading works",
    body: (
      <>
        <p>
          A trader analyses the gold market and takes a position based on whether they believe the price may rise or fall. A buy (long) position benefits if
          the price rises, before costs. A sell (short) position benefits if the price falls, before costs. If the market moves the other way, the position can
          lose money.
        </p>
        <h3>What influences gold prices?</h3>
        <p>
          US dollar strength or weakness, interest rate expectations, inflation data, central bank decisions, geopolitical uncertainty, investor demand, central
          bank gold purchases and wider market sentiment. These factors interact in complex ways. No single event or indicator reliably predicts the next price
          movement.
        </p>
      </>
    ),
  },
  {
    id: "terms",
    title: "Important terms",
    body: (
      <dl className="legal__terms">
        <dt>XAUUSD quote</dt>
        <dd>The quoted value of gold against the US dollar. Unit and contract details depend on the provider.</dd>
        <dt>Troy ounce</dt>
        <dd>A unit commonly used for precious metals. One troy ounce is about 31.1035 grams.</dd>
        <dt>Spread</dt>
        <dd>The difference between the buy and sell quotes.</dd>
        <dt>Lot or contract size</dt>
        <dd>The quantity of gold exposure in one lot or contract. It varies by provider.</dd>
        <dt>Margin and leverage</dt>
        <dd>The funds required and the exposure provided for a position. Leverage magnifies both gains and losses.</dd>
        <dt>Swap or overnight charge</dt>
        <dd>A possible financing or holding cost for positions kept open overnight. Check the provider’s fee schedule.</dd>
      </dl>
    ),
  },
  {
    id: "example",
    title: "An example",
    body: (
      <p>
        If a platform quotes XAUUSD at 2,300 and the price later moves to 2,310, the quoted gold price has risen by 10 US dollars per stated unit. The profit or
        loss on a trade cannot be worked out from this movement alone: contract size, position size, direction, spread, fees, financing and execution price
        are also needed. This is an illustration, not a live quote or a trade signal.
      </p>
    ),
  },
  {
    id: "copy",
    title: "XAUUSD copy-trading",
    body: (
      <>
        <p>
          Copy-trading lets you link an eligible trading account to a selected trader or strategy provider, so that trades may be repeated in your account. In
          XAUUSD copy-trading, the copied positions are in gold priced in US dollars, within the instruments and settings the platform supports.
        </p>
        <h3>How it generally works</h3>
        <ol>
          <li>You review the strategy, the provider’s details, the product information and the risk disclosures.</li>
          <li>You check that the broker and platform are suitable and legally available where you live.</li>
          <li>If you choose to go ahead, you connect an eligible account and pick the available copy settings or allocation.</li>
          <li>When the strategy provider opens, changes or closes a trade, the platform may repeat it in your account.</li>
          <li>You watch your account and use the platform’s controls to pause or stop copying, under the platform’s terms.</li>
        </ol>
        <h3>Master account and copier account</h3>
        <p>
          The master (strategy) account is the account whose trades are followed. The copier account is your own account, where copied trades may be placed.
          Your results can differ from the master account’s.
        </p>
      </>
    ),
  },
  {
    id: "differ",
    title: "Why your results can differ",
    body: (
      <p>
        Account balance, allocation settings, position sizing, timing, execution prices, spreads, slippage, commissions, overnight financing, platform delays,
        liquidity and account conditions can all change the outcome. Copying a trade does not guarantee the same entry price, exit price or result.
      </p>
    ),
  },
  {
    id: "check",
    title: "What to check before connecting",
    body: (
      <ul>
        <li>Which exact XAUUSD product is traded: spot metal, CFD or another derivative?</li>
        <li>Which broker and trading platform are used, and who regulates them?</li>
        <li>What are the contract size, leverage, margin requirement and minimum trade size?</li>
        <li>What spreads, commissions, swaps and other charges apply?</li>
        <li>Can you set risk limits or stop copying? What happens to open trades when you disconnect?</li>
        <li>How are profits, losses and any profit share calculated?</li>
        <li>Are performance figures verified and shown after all costs?</li>
      </ul>
    ),
  },
  {
    id: "risks",
    title: "Understand the risks",
    body: (
      <>
        <p>
          Gold can move sharply on economic releases, central bank announcements, currency moves and unexpected world events. Leveraged XAUUSD products can turn
          small price moves into large gains or losses. Spreads may widen, execution may slip, and overnight financing or other charges may apply. A stop-loss
          may not give the exact exit price in fast markets.
        </p>
        <p>
          Copy-trading does not remove market risk or guarantee that you will match the strategy provider’s performance. A provider can make losing trades, a
          strategy can have large drawdowns, and you may lose some or all of the money you commit. Past performance is not a reliable indicator of future
          results.
        </p>
        <h3>Responsible participation</h3>
        <ul>
          <li>Understand the product specification and all charges before taking part.</li>
          <li>Avoid excessive leverage and never borrow money to trade.</li>
          <li>Only risk money you can afford to lose.</li>
          <li>Look at losses and drawdowns, not only profitable periods.</li>
          <li>Know how to pause copying, close positions and withdraw funds.</li>
          <li>Do not treat a daily target or a past return as a promise.</li>
        </ul>
        <p>We do not promise any fixed daily, weekly or monthly return, and nothing here is risk-free.</p>
      </>
    ),
  },
  {
    id: "faq",
    title: "Questions",
    body: (
      <>
        <h3>Is XAUUSD the same as buying physical gold?</h3>
        <p>
          Not necessarily. XAUUSD is a symbol for gold priced in US dollars. On a trading platform it may be a derivative or another financial product, and it
          may not give you ownership or delivery of physical gold. Read the product specification.
        </p>
        <h3>Does XAUUSD always move opposite to the US dollar?</h3>
        <p>They sometimes move in opposite directions, but the relationship is not constant. Other market forces also affect gold prices.</p>
        <h3>Does copy-trading guarantee profit?</h3>
        <p>No. Copied trades can lose money. The provider’s past results do not guarantee future results, and copier accounts can have different outcomes.</p>
        <h3>Will my result be identical to the master account?</h3>
        <p>Not necessarily. Timing, execution, spreads, slippage, fees, financing, account balance and copy settings can all affect results.</p>
        <h3>Can I stop copying at any time?</h3>
        <p>
          This depends on the platform and the service agreement. Before connecting an account, confirm how to pause or disconnect copying, what happens to open
          positions, and whether any restrictions or charges apply.
        </p>
      </>
    ),
  },
  {
    id: "india",
    title: "For Indian residents",
    body: (
      <>
        <p>
          How XAUUSD is treated in law depends on the instrument, its contract structure, the platform, the counterparties and the service provided. A platform
          label such as “XAUUSD” does not by itself mean a product is authorised or permitted for Indian residents.
        </p>
        <p>
          The Reserve Bank of India states that residents may make forex transactions only with authorised persons and for permitted purposes. Permitted
          electronic forex transactions must be made on RBI-authorised electronic trading platforms or recognised stock exchanges, under RBI conditions. The RBI
          also states that its Alert List is not exhaustive, and that a platform missing from the list is not thereby authorised.
        </p>
        <p>
          Do not assume an overseas broker, offshore CFD, social copy platform or signal service is lawful for Indian residents just because an account can be
          opened online. Read the{" "}
          <a className="link" href="https://rbi.org.in/SCRIPts/FAQDisplay.aspx?Id=146" target="_blank" rel="noopener noreferrer">
            RBI’s forex transactions FAQs
          </a>{" "}
          and get professional advice before taking part.
        </p>
      </>
    ),
  },
  {
    id: "disclosure",
    title: "Risk disclosure",
    body: (
      <>
        <p>{goldRisk}</p>
        <p>This guide is general education. It is not investment advice, legal advice or a recommendation to trade.</p>
      </>
    ),
  },
];

export default function GoldPage() {
  return (
    <LegalPage
      eyebrow="Wealth guide"
      title={
        <>
          <span>XAUUSD gold</span> and copy-trading, in plain words.
        </>
      }
      lede="What XAUUSD is, how gold trading and copy-trading work, and the risks to understand before you link an account."
      updated="26 December 2026"
      sections={sections}
    />
  );
}
