import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { contact } from "@/lib/contact";
import { riskLine } from "@/lib/content";

export const metadata: Metadata = {
  title: "Terms of use | 1% Daily Healthy Wealthy",
  description: "The terms for using the website, joining live classes and the 30 day challenge, and the risks of copy-trading.",
};

const sections: LegalSection[] = [
  {
    id: "agree",
    title: "Using this website",
    body: (
      <>
        <p>
          These terms apply when you use healthywealthy.club, register with the club or book a class. If you do not agree with them, please do not use the
          website.
        </p>
        <p>If you are under 18, use the website and join classes only with the agreement of a parent or guardian. Copy-trading is for adults only.</p>
      </>
    ),
  },
  {
    id: "classes",
    title: "Live classes",
    body: (
      <ul>
        <li>Live classes on Google Meet are free for members.</li>
        <li>Class times, teachers and links can change, and a class can be paused or cancelled. If you have booked, we will try to let you know by email.</li>
        <li>Your join link is for you. Please do not share it or post it in public.</li>
        <li>Be respectful to teachers and other members. We may remove anyone who disrupts a class.</li>
        <li>Do not record a class or share images of other members without their permission.</li>
      </ul>
    ),
  },
  {
    id: "health",
    title: "Your health",
    body: (
      <>
        <p>
          Classes are for general fitness and wellbeing. They are not medical advice or treatment. Speak to a doctor before you start if you are pregnant, injured,
          recovering from surgery or have a health condition.
        </p>
        <p>Work at your own pace, and stop if you feel pain, dizziness or shortness of breath. You are responsible for choosing what is safe for you.</p>
      </>
    ),
  },
  {
    id: "challenge",
    title: "Challenge and leaderboard",
    body: (
      <p>
        Attendance is counted when you open your join link during a class. The leaderboard is updated every night and we may correct mistakes or remove entries
        that are not genuine. It shows your first name, last initial and city, as explained in our{" "}
        <a className="link" href="/privacy/#leaderboard">
          privacy policy
        </a>
        .
      </p>
    ),
  },
  {
    id: "trading",
    title: "Copy-trading and risk",
    body: (
      <>
        <p>
          <b>{riskLine}</b>
        </p>
        <ul>
          <li>Copy-trading places real trades in your own trading account. You can lose some or all of the money you trade with.</li>
          <li>Any daily or monthly figure we mention is a target, not a promise of returns.</li>
          <li>Your money stays with your own broker. We do not hold it.</li>
          <li>There is no joining or monthly fee. The club takes 50% of the profit on copied trades.</li>
          <li>You can stop copying at any time by changing your trading account password.</li>
          <li>The trading institute is a separate entity and is not part of this programme.</li>
        </ul>
        <p>
          Nothing on this website is personal investment, tax or legal advice. Consider your own circumstances, and speak to a registered adviser if you are unsure.
          You cannot link a trading account through this website.
        </p>
      </>
    ),
  },
  {
    id: "prices",
    title: "Market prices",
    body: <p>Prices and charts come from a third party, can be delayed or wrong, and are for information only. Check with your broker before you make any decision.</p>,
  },
  {
    id: "fair",
    title: "Fair use",
    body: (
      <ul>
        <li>Give your own, correct details in our forms.</li>
        <li>Do not send spam, book in someone else&apos;s name without their permission, or try to break into or overload the website.</li>
        <li>The club&apos;s name, logo and text belong to the club. Some photos and videos belong to others and are used under their licences.</li>
      </ul>
    ),
  },
  {
    id: "others",
    title: "Other services",
    body: <p>We link to services such as Google Meet, WhatsApp, Instagram and Google Maps. They have their own terms, and we are not responsible for how they work.</p>,
  },
  {
    id: "liability",
    title: "Our responsibility",
    body: (
      <p>
        We work to keep the website and classes running well, but we cannot promise they will always be available or free of mistakes. As far as the law allows, we
        are not responsible for losses that come from using the website, joining a class or trading. Nothing here removes rights that the law gives you.
      </p>
    ),
  },
  {
    id: "law",
    title: "Law, changes and contact",
    body: (
      <>
        <p>Indian law applies to these terms, and the courts in Bengaluru, Karnataka will deal with any dispute.</p>
        <p>We may update these terms. The date at the top shows the latest version.</p>
        <p>
          Questions? Email{" "}
          <a className="link" href={`mailto:${contact.email}`}>
            {contact.email}
          </a>{" "}
          or call{" "}
          <a className="link" href={contact.tel}>
            {contact.phone}
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function TermsRoute() {
  return (
    <LegalPage
      eyebrow="Terms of use"
      title={
        <>
          <span>The terms,</span> in plain words.
        </>
      }
      lede="What to expect from the club, what we ask of you, and the risks to know before you trade."
      updated="16 December 2026"
      sections={sections}
    />
  );
}
