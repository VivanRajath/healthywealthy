import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { ServicesPage } from "@/components/ServicesPage";
import { Footer } from "@/components/Sections";

export const metadata: Metadata = {
  title: "Services | 1% Daily Healthy Wealthy",
  description: "Free live morning sessions, live classes and a 30 day challenge for your health. Copy-trading into your own account and live market tools for your wealth.",
};

export default function ServicesRoute() {
  return (
    <>
      <Nav />
      <main id="main">
        <ServicesPage />
      </main>
      <Footer />
    </>
  );
}
