import { Quote } from "lucide-react";
import { img } from "@/lib/content";

/*
  Placeholder testimonials for the design. Replace with real member quotes,
  collected with written consent, before launch. Avoid quotes about returns.
*/
const quotes = [
  {
    side: "health",
    text: "My parents and I join from two cities. It is our daily thing.",
    name: "Aditya and family",
    meta: "Members for 1 year, Delhi and Lucknow",
    tag: "Community",
    image: img("1545205597-3d9d02c29597", 160),
  },
  {
    side: "health",
    text: "What finally worked was a real coach at 6:30 every morning.",
    name: "Priya S.",
    meta: "Member for 8 months, Pune",
    tag: "Health",
    image: img("1506126613408-eca07ce68773", 160),
  },
  {
    side: "health",
    text: "By day twenty I did not need the leaderboard to get out of bed.",
    name: "Vikram T.",
    meta: "Member for 4 months, Bengaluru",
    tag: "Challenge",
    image: img("1571019613454-1cb2f99b2d8b", 160),
  },
  {
    side: "health",
    text: "The breathwork at 6:30 is the calmest part of my day.",
    name: "Meera R.",
    meta: "Member for 5 months, Chennai",
    tag: "Health",
    image: img("1534528741775-53994a69daeb", 160),
  },
  {
    side: "wealth",
    text: "My money stays in my own account, and I can see every trade.",
    name: "Nisha K.",
    meta: "Member for 6 months, Mumbai",
    tag: "Wealth",
    image: img("1559526324-4b87b5e36e44", 160),
  },
  {
    side: "wealth",
    text: "I linked my account in one evening and can follow every copied trade.",
    name: "Rahul M.",
    meta: "Member for 7 months, Hyderabad",
    tag: "Copy-trading",
    image: img("1507003211169-0a1dd7228f2d", 160),
  },
  {
    side: "wealth",
    text: "Knowing a password change stops everything made starting easy.",
    name: "Sana A.",
    meta: "Member for 3 months, Kolkata",
    tag: "Control",
    image: img("1438761681033-6461ffad8d80", 160),
  },
  {
    side: "wealth",
    text: "I follow NIFTY on the site now instead of five different apps.",
    name: "Arjun P.",
    meta: "Member for 5 months, Ahmedabad",
    tag: "Markets",
    image: img("1500648767791-00dcc994a43e", 160),
  },
];

export function Testimonials() {
  return (
    <section className="section section--alt" id="stories">
      <div className="wrap">
        <p className="eyebrow">Together</p>
        <h2 className="h2">Members, in their words.</h2>
        <div className="quotes">
          {quotes.map((q) => (
            // Each side shows its own members (CSS on data-mode, so no flash on load).
            <figure className={`q only-${q.side}`} key={q.name}>
              <span className="q__tag">
                <Quote size={15} strokeWidth={1.6} aria-hidden />
                {q.tag}
              </span>
              <blockquote>“{q.text}”</blockquote>
              <figcaption>
                <img src={q.image} alt="" loading="lazy" decoding="async" />
                <span>
                  {q.name}
                  <small>{q.meta}</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
