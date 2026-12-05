import { Quote, User } from "lucide-react";

/*
  Placeholder testimonials while the site is new: lorem ipsum text and no names or photos.
  Replace with real member quotes, collected with written consent. Avoid quotes about returns.
*/
const lorem = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim.",
];

const quotes = [
  ...["Community", "Health", "Challenge", "Health"].map((tag, i) => ({ side: "health", tag, text: lorem[i] })),
  ...["Wealth", "Copy-trading", "Control", "Markets"].map((tag, i) => ({ side: "wealth", tag, text: lorem[i] })),
].map((q, i) => ({ ...q, id: `${q.side}-${i}` }));

export function Testimonials() {
  return (
    <section className="section section--alt" id="stories">
      <div className="wrap">
        <p className="eyebrow">Together</p>
        <h2 className="h2">Members, in their words.</h2>
        <div className="quotes">
          {quotes.map((q) => (
            // Each side shows its own members (CSS on data-mode, so no flash on load).
            <figure className={`q only-${q.side}`} key={q.id}>
              <span className="q__tag">
                <Quote size={15} strokeWidth={1.6} aria-hidden />
                {q.tag}
              </span>
              <blockquote>“{q.text}”</blockquote>
              <figcaption>
                <span className="q__av" aria-hidden>
                  <User size={18} strokeWidth={1.6} />
                </span>
                <span>
                  Member name
                  <small>City, member since 2026</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
