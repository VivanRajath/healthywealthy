import type { Metadata } from "next";
import { ArrowLeft, HeartPulse, LayoutGrid, Info } from "lucide-react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Sections";
import { Orb } from "@/components/SButton";

export const metadata: Metadata = {
  title: "Page not found | 1% Daily Healthy Wealthy",
  robots: { index: false },
};

const links = [
  { href: "/services", label: "Services", note: "Sessions, classes and copy-trading", Icon: LayoutGrid },
  { href: "/classes/yoga-meditation", label: "Yoga and Meditation", note: "Live every morning at 5:30 am", Icon: HeartPulse },
  { href: "/about", label: "About us", note: "Who we are and what we believe", Icon: Info },
];

export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main" className="pg nf">
        <div className="wrap">
          <p className="eyebrow">Error 404</p>
          <p className="nf__code" aria-hidden>
            404
          </p>
          <h1 className="pg__title">
            <span>This page took a rest day.</span> Let&apos;s get you back on track.
          </h1>
          <p className="pg__lede nf__lede">The link may be old or mistyped. Everything in the club is still one click away.</p>
          <div className="btn-row nf__btns">
            <a className="btn btn--orb" href="/">
              Back to home <Orb />
            </a>
            <a className="btn btn--ghost" href="/#join">
              Join free
            </a>
          </div>
          <ul className="pg__rows nf__links">
            {links.map(({ href, label, note, Icon }) => (
              <li key={href}>
                <a className="pg__row" href={href}>
                  <span className="pg__num">
                    <ArrowLeft size={14} aria-hidden style={{ transform: "rotate(180deg)" }} />
                  </span>
                  <span className="pg__icon" aria-hidden>
                    <Icon size={20} strokeWidth={1.6} />
                  </span>
                  <div>
                    <h3>{label}</h3>
                    <p>{note}</p>
                  </div>
                  <span />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}
