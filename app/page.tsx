import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { OnePercent } from "@/components/OnePercent";
import { About } from "@/components/About";
import { FoldPhone } from "@/components/FoldPhone";
import { Services } from "@/components/Services";
import { Health } from "@/components/Health";
import { Challenge } from "@/components/Challenge";
import { Markets } from "@/components/Markets";
import { Faq } from "@/components/Faq";
import { Enquiry } from "@/components/Enquiry";
import { Footer } from "@/components/Sections";
import { Reveals } from "@/components/Reveals";
import { JoinPopup } from "@/components/JoinPopup";

/*
  Second design. The page opens on the hero, then: why 1%, the two sides,
  the phone with its video, inside the habit (photos that fold into one frame and change part by part), Health
  and the classes, the 30 day challenge, Wealth with the live gold and crypto charts
  (member stories are off for now), questions, and the enquiry form.
  Health and Wealth are split: the side chosen in the nav (or the two sides section) decides which
  sections, parts, videos, quotes and questions show.
*/
export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <OnePercent />
        <About />
        <FoldPhone />
        <Services />
        {/* Each side shows only its own sections. The switch follows data-mode on <html>, set before paint. */}
        <div className="only-health">
          <Health />
          <Challenge />
        </div>
        <div className="only-wealth">
          <Markets />
        </div>
        {/* Member stories (components/Testimonials.tsx) are off for the launch; add <Testimonials /> back here when there are real ones. */}
        <Faq />
        <Enquiry />
      </main>
      <Footer />
      <Reveals />
      <JoinPopup />
    </>
  );
}
