import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Sections";
import { NextUp } from "@/components/NextUp";
import { ClassGrid } from "@/components/ClassGrid";

export const metadata: Metadata = {
  title: "Classes | 1% Daily Healthy Wealthy",
  description: "Live morning sessions on Google Meet: yoga and meditation every day, then gratitude, ho'oponopono, visualization or water therapy. Book your link.",
};

/* Health side: keeps the sunrise colours whichever side was chosen, like the class pages. */
export default function ClassesRoute() {
  return (
    <>
      <Nav ticker={false} />
      <main id="main" className="pg" data-mode="health">
        <div className="wrap">
          <header className="pg__head">
            <div>
              <p className="eyebrow eyebrow--sun">Live classes</p>
              <h1 className="pg__title">
                <span>Pick a class,</span> show up live.
              </h1>
            </div>
            <p className="pg__lede">Every class is live on Google Meet. Book a time and we email your link, then a reminder 30 minutes before.</p>
          </header>

          <NextUp />

          <h2 className="sub" id="all">
            All classes. <span className="muted">Open one for the flow, the level and what to bring.</span>
          </h2>
          <ClassGrid />
        </div>
      </main>
      <Footer />
    </>
  );
}
