"use client";

import { useEffect, useState } from "react";
import * as Accordion from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import { riskLine } from "@/lib/content";
import { useMode } from "./ModeProvider";

type Cat = "All" | "Health" | "Wealth" | "Challenge";

const faqs: { cat: Exclude<Cat, "All">; q: string; a: string }[] = [
  {
    cat: "Health",
    q: "Are the daily sessions really free?",
    a: "Yes, free for every member.",
  },
  {
    cat: "Health",
    q: "When are the sessions and how do I join?",
    a: "Every morning on Google Meet. Yoga and Meditation from 5:30 to 6:00, a 10 minute break, then the day's session at 6:10 (Gratitude, Ho'oponopono, Visualization or Water therapy) followed by stock market trading awareness. Book a session, or get the links every morning at 5:00 by email.",
  },
  {
    cat: "Health",
    q: "Can I change the routine to suit me?",
    a: "Yes. Shorten it, change the focus or take a rest day. Camera on or off.",
  },
  {
    cat: "Wealth",
    q: "How does copy-trading work?",
    a: "You link your own trading account. Gold (XAUUSD) trades from the master account are placed in yours, sized to your balance and settings.",
  },
  {
    cat: "Wealth",
    q: "What is XAUUSD?",
    a: "Gold priced in US dollars. On a trading platform it may be a derivative, so it does not necessarily mean you own physical gold. The gold guide explains more.",
  },
  {
    cat: "Wealth",
    q: "Who holds my money?",
    a: "You do. Funds stay with your broker and you can withdraw any time.",
  },
  {
    cat: "Wealth",
    q: "How do I stop copying trades?",
    a: "Change your trading account password. Copying stops automatically.",
  },
  {
    cat: "Wealth",
    q: "What does it cost?",
    a: "No joining or monthly fee. We keep 50% of profit on copied trades, nothing else.",
  },
  {
    cat: "Wealth",
    q: "Is profit guaranteed?",
    a: `No. Copied trades can lose money, and no fixed or guaranteed return is promised. ${riskLine}`,
  },
  {
    cat: "Wealth",
    q: "Will my result be the same as the master account?",
    a: "Not necessarily. Timing, execution prices, spreads, slippage, fees, overnight charges, your balance and your copy settings can all change the result.",
  },
  {
    cat: "Wealth",
    q: "Can Indian residents take part?",
    a: "RBI rules allow forex transactions by Indian residents only through authorised persons and RBI-authorised platforms or recognised exchanges. Check that your broker and platform are permitted where you live, and get professional advice before taking part.",
  },
  {
    cat: "Wealth",
    q: "Is the trading institute part of this?",
    a: "No. It is a separate entity.",
  },
  {
    cat: "Challenge",
    q: "How does the 30 day challenge work?",
    a: "Each month has a theme. Sessions build your streak and the most consistent members win.",
  },
  {
    cat: "Challenge",
    q: "What if I miss a day?",
    a: "Your streak resets, but your monthly score stays.",
  },
];

// Health shows its own and the challenge's questions, with filters; Wealth shows only its own.
const sideCats: Record<"health" | "wealth", Cat[]> = {
  health: ["All", "Health", "Challenge"],
  wealth: [],
};

export function Faq() {
  const { mode } = useMode();
  const cats = sideCats[mode];
  const pool = faqs.filter((f) => (mode === "wealth" ? f.cat === "Wealth" : f.cat !== "Wealth"));
  const [cat, setCat] = useState<Cat>("All");
  const [open, setOpen] = useState<string>(faqs[0].q);
  const list = pool.filter((f) => cat === "All" || f.cat === cat);

  useEffect(() => {
    setCat("All");
    setOpen(faqs.find((f) => (mode === "wealth" ? f.cat === "Wealth" : f.cat !== "Wealth"))!.q);
  }, [mode]);

  return (
    <section className="section" id="faq">
      <div className="wrap faq">
        <div>
          <p className="eyebrow">Ask</p>
          <h2 className="h2">
            Questions,
            <br />
            <span className="muted">answered.</span>
          </h2>
          {cats.length > 0 && (
            <div className="filters" role="tablist" aria-label="Filter questions">
              {cats.map((c) => (
                <button key={c} role="tab" aria-selected={cat === c} className={`seg${cat === c ? " is-on" : ""}`} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Radix Accordion: arrow keys, Home and End move between questions; state is announced. */}
        <Accordion.Root type="single" collapsible value={open} onValueChange={setOpen} className="qa">
          {list.map((f) => (
            <Accordion.Item key={f.q} value={f.q} className="qa__item">
              <Accordion.Header asChild>
                <h3 className="qa__h">
                  <Accordion.Trigger className="qa__trigger">
                    <span className="qa__cat">{f.cat}</span>
                    <span className="qa__q">{f.q}</span>
                    <Plus className="qa__icon" size={22} strokeWidth={1.4} aria-hidden />
                  </Accordion.Trigger>
                </h3>
              </Accordion.Header>
              <Accordion.Content className="qa__a">
                <p>{f.a}</p>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}
