import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { AboutPage } from "@/components/AboutPage";
import { Footer } from "@/components/Sections";

export const metadata: Metadata = {
  title: "About us | 1% Daily Healthy Wealthy",
  description: "One club with two sides: a free live morning session for your body, and copy-trading into your own account for your money.",
};

export default function AboutRoute() {
  return (
    <>
      <Nav />
      <main id="main">
        <AboutPage />
      </main>
      <Footer />
    </>
  );
}
