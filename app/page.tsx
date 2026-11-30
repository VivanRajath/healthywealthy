import { Intro } from "@/components/Intro";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { OnePercent } from "@/components/OnePercent";
import { About } from "@/components/About";
import { FoldPhone } from "@/components/FoldPhone";
import { Services } from "@/components/Services";
import { Health } from "@/components/Health";
import { Challenge } from "@/components/Challenge";
import { Markets } from "@/components/Markets";
import { Testimonials } from "@/components/Testimonials";
import { Faq } from "@/components/Faq";
import { Enquiry } from "@/components/Enquiry";
import { Footer } from "@/components/Sections";
import { Reveals } from "@/components/Reveals";
import { JoinPopup } from "@/components/JoinPopup";

/*
  Second design. The page opens on the particle intro, then: hero, why 1%, the two sides,
  the phone with its video, inside the habit (photos that fold into one frame and change part by part), Health
  and the classes, the 30 day challenge, Wealth with the live market terminal, member
  stories, questions, and the enquiry form.
  Health and Wealth are split: the side chosen in the intro or the nav decides which
  sections, parts, videos, quotes and questions show.
*/
export default function Home() {
  return (
    <>
      <Intro />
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
        <Testimonials />
        <Faq />
        <Enquiry />
      </main>
      <Footer />
      <Reveals />
      <JoinPopup />
    </>
  );
}
