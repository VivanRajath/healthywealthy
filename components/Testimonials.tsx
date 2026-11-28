import { Quote } from "lucide-react";
import { img } from "@/lib/content";

/*
  Placeholder testimonials for the design. Replace with real member quotes,
  collected with written consent, before launch. Avoid quotes about returns.
*/
const quotes = [
  {
    text: "My parents and I join from two cities. It is our daily thing.",
    name: "Aditya and family",
    meta: "Members for 1 year, Delhi and Lucknow",
    tag: "Community",
    image: img("1545205597-3d9d02c29597", 160),
  },
  {
    text: "What finally worked was a real coach at 6:30 every morning.",
    name: "Priya S.",
    meta: "Member for 8 months, Pune",
    tag: "Health",
    image: img("1506126613408-eca07ce68773", 160),
  },
  {
    text: "By day twenty I did not need the leaderboard to get out of bed.",
    name: "Vikram T.",
    meta: "Member for 4 months, Bengaluru",
    tag: "Challenge",
    image: img("1571019613454-1cb2f99b2d8b", 160),
  },
  {
    text: "My money stays in my own account, and I can see every trade.",
    name: "Nisha K.",
    meta: "Member for 6 months, Mumbai",
    tag: "Wealth",
    image: img("1559526324-4b87b5e36e44", 160),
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
            <figure className="q" key={q.name}>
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
