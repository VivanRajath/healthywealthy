"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { HeartPulse, Coins } from "lucide-react";
import { Logo } from "./Logo";
import { Orb } from "./SButton";
import { useMode } from "./ModeProvider";
import { TickerTape } from "./TickerTape";
import type { Mode } from "@/lib/content";

// Links with a mode show only on that side (CSS on data-mode, so no flash on load).
const links: { href: string; label: string; mode?: Mode }[] = [
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/#health", label: "Health", mode: "health" },
  { href: "/classes/", label: "Classes", mode: "health" },
  { href: "/#challenge", label: "Challenge", mode: "health" },
  { href: "/leaderboards", label: "Leaderboard", mode: "health" },
  { href: "/#wealth", label: "Wealth", mode: "wealth" },
  { href: "/#markets", label: "Live charts", mode: "wealth" },
  { href: "/gold", label: "Gold guide", mode: "wealth" },
  { href: "/#faq", label: "Questions" },
];

const sides: { id: Mode; label: string; Icon: typeof HeartPulse }[] = [
  { id: "health", label: "Health", Icon: HeartPulse },
  { id: "wealth", label: "Wealth", Icon: Coins },
];

/* Health or Wealth, always in reach. Switching recolours the site and reshapes the hero. */
function SideToggle({ group }: { group: string }) {
  const { mode, setMode } = useMode();
  return (
    <div className="navside" role="radiogroup" aria-label="Choose a side of the club">
      {sides.map(({ id, label, Icon }) => {
        const on = mode === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} className={`navside__btn${on ? " is-on" : ""}`} data-side={id} onClick={() => setMode(id)}>
            {on && <motion.span layoutId={`navside-pill-${group}`} className="navside__pill" transition={{ type: "spring", stiffness: 480, damping: 38 }} />}
            <Icon size={14} strokeWidth={2} aria-hidden />
            <span className="navside__label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// Class pages are about health only, so they leave the market ticker and the side switch out.
export function Nav({ ticker = true, sides: showSides = true }: { ticker?: boolean; sides?: boolean }) {
  const { mode, setMode } = useMode();
  const sheetLinks = links.filter((l) => !l.mode || l.mode === mode);
  // The About and Services links are marked on their own pages.
  const path = usePathname().replace(/\/$/, "");
  const isCur = (href: string) => (href.startsWith("/#") ? path === "" && !!cur && href.endsWith("#" + cur) : path === href);
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState("");
  // The ticker tucks away while you read down the page and returns when you scroll back up.
  const [tucked, setTucked] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const v = window.scrollY;
        const d = v - last.current;
        if (Math.abs(d) > 6) {
          setTucked(d > 0 && v > 240);
          last.current = v;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // The link for the section in the middle of the screen is marked as current.
    const ids = links.map((l) => l.href.split("#")[1]).filter(Boolean);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCur(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  const go = (l: (typeof links)[number]) => {
    if (l.mode) setMode(l.mode);
    setOpen(false);
  };

  return (
    <header className={`navwrap${tucked ? " is-tucked" : ""}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="nav">
        <Logo />
        <nav className="nav__links" aria-label="Main">
          {links.map((l) => (
            <a key={l.label} href={l.href} className={`${l.mode ? `only-${l.mode}` : ""}${isCur(l.href) ? " is-cur" : ""}`} onClick={() => go(l)}>
              {l.label}
            </a>
          ))}
        </nav>
        {showSides && <SideToggle group="bar" />}
        <a className="btn btn--orb btn--sm nav__cta" href="/#join">
          Join free <Orb />
        </a>

        {/* Phone and tablet: a full-screen menu with focus kept inside it. */}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="nav__toggle" aria-label={open ? "Close menu" : "Open menu"}>
            <span />
            <span />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="sheet" aria-describedby={undefined}>
              <div className="sheet__bar">
                <Logo />
                <Dialog.Close className="nav__toggle is-open" aria-label="Close menu">
                  <span />
                  <span />
                </Dialog.Close>
              </div>
              <Dialog.Title className="sheet__label">Menu</Dialog.Title>
              <nav className="sheet__links" aria-label="Menu">
                {sheetLinks.map((l, i) => (
                  <a key={l.label} href={l.href} onClick={() => go(l)} style={{ "--i": i } as React.CSSProperties}>
                    <span className="sheet__num">{String(i + 1).padStart(2, "0")}</span>
                    {l.label}
                  </a>
                ))}
                <a href="/#join" onClick={() => setOpen(false)} style={{ "--i": sheetLinks.length } as React.CSSProperties}>
                  <span className="sheet__num">{String(sheetLinks.length + 1).padStart(2, "0")}</span>
                  Join free
                </a>
              </nav>
              {showSides && <SideToggle group="sheet" />}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      {ticker && (
        // The market tape belongs to the Wealth side.
        <div className="nav__tape only-wealth">
          <div>
            <TickerTape />
          </div>
        </div>
      )}
    </header>
  );
}
