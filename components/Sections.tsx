import { Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { contact } from "@/lib/contact";
import { InstagramIcon } from "./InstagramIcon";
import { Logo } from "./Logo";
import { FootWord } from "./FootWord";
import { FootHolly } from "./Christmas";
import { riskLine } from "@/lib/content";
import { classes } from "@/lib/classes";

const cols = [
  { title: "Classes", links: classes.map((c) => [c.name, `/classes/${c.slug}/`]) },
  { title: "Wealth", links: [["How copy-trading works", "/#wealth"], ["Markets", "/#markets"], ["Fees", "/#faq"], ["Risk disclosure", "/#risk"]] },
  { title: "Club", links: [["About us", "/about"], ["Services", "/services"], ["30 day challenge", "/#challenge"], ["Leaderboard", "/leaderboards"], ["Blog", "/blogs"], ["Join free", "/#join"]] },
];

/* Footer on every page: brand and links, the full risk disclosure, then the big 1%. */
export function Footer() {
  return (
    <footer className="foot">
      <FootHolly />
      <div className="wrap">
        <div className="foot__top">
          <div className="foot__brand">
            <Logo />
            <p>1% better every day, in body and money.</p>
            <ul className="foot__contact">
              <li>
                <Mail size={15} aria-hidden />
                <a className="link" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </li>
              <li>
                <Phone size={15} aria-hidden />
                <a className="link" href={contact.tel}>
                  {contact.phone}
                </a>
              </li>
              <li>
                <MessageCircle size={15} aria-hidden />
                <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                  WhatsApp us
                </a>
              </li>
              <li>
                <InstagramIcon size={15} aria-hidden />
                <a className="link" href={contact.instagram} target="_blank" rel="noopener noreferrer">
                  @dailyhealthywealthy.club
                </a>
              </li>
              <li className="foot__addr">
                <MapPin size={15} aria-hidden />
                <a className="link" href={contact.maps} target="_blank" rel="noopener noreferrer">
                  {contact.address.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </a>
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

        {/* The club's line in particles, like the hero: the pointer scatters the dots. */}
        <FootWord />
        <div className="foot__row">
          <span>© {new Date().getFullYear()} 1% Daily Healthy Wealthy. All rights reserved.</span>
          <span className="foot__legal">
            <a className="link" href="/privacy/">Privacy policy</a>
            <a className="link" href="/terms/">Terms of use</a>
          </span>
          <a className="foot__credit" href="https://lensandlayers.in/" target="_blank" rel="noopener noreferrer">
            Site created by <b>Lens and Layers Digital Solution</b>
          </a>
        </div>
      </div>
    </footer>
  );
}
