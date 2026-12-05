import type { Metadata } from "next";
import { PenLine } from "lucide-react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Sections";
import { Orb } from "@/components/SButton";

export const metadata: Metadata = {
  title: "Blog | 1% Daily Healthy Wealthy",
  description: "Notes on small daily habits for your body and your money.",
};

/* Empty for now. Posts go in the list below when the client starts writing. */
export default function BlogsRoute() {
  return (
    <>
      <Nav />
      <main id="main" className="pg">
        <div className="wrap">
          <header className="pg__head">
            <div>
              <p className="eyebrow">Blog</p>
              <h1 className="pg__title">
                <span>Notes on getting</span> 1% better.
              </h1>
            </div>
            <p className="pg__lede">Small habits for your body and your money, written by the club.</p>
          </header>

          <div className="blog__empty">
            <span className="pg__icon" aria-hidden>
              <PenLine size={20} strokeWidth={1.6} />
            </span>
            <div>
              <h2>No posts yet.</h2>
              <p>The first posts are on their way. Join the club and you will hear when they are up.</p>
            </div>
            <a className="btn btn--orb" href="/#join">
              Join free <Orb />
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
