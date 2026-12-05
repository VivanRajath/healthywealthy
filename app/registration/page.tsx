import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { RegistrationForm } from "@/components/RegistrationForm";

/* Launch day registration. Not in the menu: shared as a direct link only. */
export const metadata: Metadata = {
  title: "Register | 1% Daily Healthy Wealthy",
  description: "Register for 1% Daily Healthy Wealthy: free live sessions every morning at 5:30 am.",
  robots: { index: false, follow: false },
};

export default function RegistrationRoute() {
  return (
    <main id="main" className="reg">
      <div className="reg__wrap">
        <header className="reg__head">
          <Logo />
          <p className="eyebrow">Launch day registration</p>
          <h1 className="reg__title">
            <span>Join the club.</span> Day 1 starts now.
          </h1>
          <p className="reg__lede">Free live sessions every morning at 5:30 am. Fill in your details and we will confirm by email and WhatsApp.</p>
        </header>
        <RegistrationForm />
      </div>
    </main>
  );
}
