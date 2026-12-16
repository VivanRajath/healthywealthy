import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Sections";

export type LegalSection = { id: string; title: string; body: ReactNode };

/* Shared layout for /privacy and /terms: a heading, then a contents list beside the text. */
export function LegalPage({ eyebrow, title, lede, updated, sections }: { eyebrow: string; title: ReactNode; lede: string; updated: string; sections: LegalSection[] }) {
  return (
    <>
      <Nav />
      <main id="main" className="pg">
        <div className="wrap">
          <header className="pg__head">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              <h1 className="pg__title">{title}</h1>
            </div>
            <p className="pg__lede">
              {lede} <span className="legal__date">Last updated {updated}.</span>
            </p>
          </header>
          <div className="legal">
            <nav className="legal__toc" aria-label="On this page">
              <ol>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="legal__body">
              {sections.map((s) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                  <h2 id={`${s.id}-h`}>{s.title}</h2>
                  {s.body}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
