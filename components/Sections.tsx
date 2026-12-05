import { Mail, Phone, MapPin } from "lucide-react";
import { Logo } from "./Logo";
import { riskLine } from "@/lib/content";
import { classes } from "@/lib/classes";

const cols = [
  { title: "Classes", links: classes.map((c) => [c.name, `/classes/${c.slug}/`]) },
  { title: "Wealth", links: [["How copy-trading works", "/#wealth"], ["Markets", "/#markets"], ["Fees", "/#faq"], ["Risk disclosure", "/#risk"]] },
  { title: "Club", links: [["About us", "/about"], ["Services", "/services"], ["30 day challenge", "/#challenge"], ["Member stories", "/#stories"], ["Blog", "/blogs"], ["Join free", "/#join"]] },
];

/* Footer on every page: brand and links, the full risk disclosure, then the big 1%. */
export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot__top">
          <div className="foot__brand">
            <Logo />
            <p>1% better every day, in body and money.</p>
            <ul className="foot__contact">
              <li>
                <Mail size={15} aria-hidden />
                <a className="link" href="mailto:contact@healthywealthy.club">
                  contact@healthywealthy.club
                </a>
              </li>
              <li>
                <Phone size={15} aria-hidden />
                +91 80000 00000
              </li>
              <li>
                <MapPin size={15} aria-hidden />
                India
              </li>
            </ul>
          </div>
          {cols.map((col) => (
            <div key={col.title} className="foot__col">
              <h3>{col.title}</h3>
              <ul>
                {col.links.map(([l, h]) => (
                  <li key={l}>
                    <a href={h} className="link">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="foot__risk" id="risk">
          <h3>Risk disclosure</h3>
          <p>
            {riskLine} Copy-trading places real trades in your own trading account, and you can lose some or all of the money you trade with. Any daily or
            monthly figure we mention is a target, not an assurance of returns. The trading institute is a separate entity and is not part of this
            programme. Please read the full terms and consider your own circumstances before linking an account.
          </p>
        </div>

        {/* The club's line. On hover a film grain runs through the letters (styles in site.css). */}
        <p className="foot__word" data-text="1% better every day.">
          <span className="foot__pct">1%</span> better every day.
        </p>
        <div className="foot__row">
          <span>© {new Date().getFullYear()} 1% Daily Healthy Wealthy. All rights reserved.</span>
          <span>Registration and regulatory details will be listed here before launch.</span>
          <a className="foot__credit" href="https://lensandlayers.in/" target="_blank" rel="noopener noreferrer">
            Site created by <b>Lens and Layers Digital Solution</b>
          </a>
        </div>
      </div>
    </footer>
  );
}
