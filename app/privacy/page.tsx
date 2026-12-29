import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { contact } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy policy | 1% Daily Healthy Wealthy",
  description: "What details the club collects, why, who handles them, and how to have them corrected or deleted.",
};

const mail = (
  <a className="link" href={`mailto:${contact.email}`}>
    {contact.email}
  </a>
);

/* Keep this in step with the forms (worker/index.js, worker/classes.js) and the sheets (google/). */
const sections: LegalSection[] = [
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>We collect the details you type into our forms:</p>
        <ul>
          <li><b>Registration:</b> name, gender, mobile and WhatsApp numbers, email, date of birth and place.</li>
          <li><b>Join popup:</b> name, mobile number, email and date of birth.</li>
          <li><b>Enquiry:</b> name, mobile number, email if you give it, what you are interested in and your message.</li>
          <li><b>Class booking:</b> name, mobile number, email, place, the class and time, and which reminders you asked for.</li>
        </ul>
        <p>We also keep some records as you use the club:</p>
        <ul>
          <li><b>Attendance:</b> the class, date and time, when you open a join link during a class.</li>
          <li><b>Emails:</b> which class emails we sent you, and whether they were sent.</li>
          <li><b>Abuse checks:</b> your internet address is used to limit repeated form entries. We store it only in scrambled form, for up to two days.</li>
        </ul>
        <p>This website does not ask for your bank details, trading account number or any password.</p>
      </>
    ),
  },
  {
    id: "use",
    title: "Why we use it",
    body: (
      <ul>
        <li>To register you, answer your enquiry and contact you about the club by phone, WhatsApp or email.</li>
        <li>To book your classes and send your confirmations, join links, reminders and any changes.</li>
        <li>To send the 5:00 am morning email (a quote and the day's session links) or the link before every class, only if you tick the box for it.</li>
        <li>To run the 30 day challenge and its leaderboard.</li>
        <li>To keep the website safe from spam and misuse.</li>
      </ul>
    ),
  },
  {
    id: "leaderboard",
    title: "What others can see",
    body: (
      <>
        <p>
          If you attend classes, you may appear on the public leaderboard. It shows your first name, the first letter of your last name, your city and your
          attendance figures. Your phone number and email are never shown there.
        </p>
        <p>If you would rather not appear, email us at {mail}.</p>
        <p>Classes run on Google Meet, so other people in a class can see the name on your Google account, and your video if your camera is on.</p>
      </>
    ),
  },
  {
    id: "share",
    title: "Who handles it for us",
    body: (
      <>
        <p>Our team sees your details so it can run the club. These companies handle data for the website to work:</p>
        <ul>
          <li><b>Google:</b> spreadsheets where details are stored, form reply emails and Google Meet classes.</li>
          <li><b>Cloudflare:</b> runs the website, stores class bookings and gives us visitor statistics.</li>
          <li><b>Brevo:</b> sends class emails.</li>
          <li><b>Unsplash and Mixkit:</b> supply some photos and videos. Your browser loads these from them directly, so they see your internet address.</li>
        </ul>
        <p>These companies may store or handle data outside India. We may also share details if the law requires it.</p>
      </>
    ),
  },
  {
    id: "browser",
    title: "What is saved in your browser",
    body: (
      <p>
        The website remembers two things in your browser: whether you chose Health or Wealth, and whether you have closed or filled in the join popup. Clearing
        your browser data removes both.
      </p>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: <p>We keep your details while you are part of the club or while we need them for the reasons above. Ask us to delete them and we will, unless the law requires us to keep something.</p>,
  },
  {
    id: "choices",
    title: "Your choices",
    body: (
      <>
        <p>Email {mail} to:</p>
        <ul>
          <li>see the details we hold about you;</li>
          <li>correct or update them;</li>
          <li>have them deleted;</li>
          <li>withdraw your consent to being contacted;</li>
          <li>raise a complaint about how we handle your details.</li>
        </ul>
        <p>Class emails have a link at the bottom to stop them. We may ask a question or two first, to be sure the request is from you.</p>
      </>
    ),
  },
  {
    id: "children",
    title: "Under 18s",
    body: <p>If you are under 18, a parent or guardian must agree before you give us your details. If a child has sent us details without that, email us and we will delete them.</p>,
  },
  {
    id: "safety",
    title: "Keeping it safe",
    body: <p>Forms are sent over an encrypted connection, entries are checked and limited, and class links are only sent by email. No website is completely secure, so please do not put passwords or bank details in a message to us.</p>,
  },
  {
    id: "contact",
    title: "Changes and contact",
    body: (
      <>
        <p>If this policy changes, we will update this page and the date at the top.</p>
        <p>
          1% Daily Healthy Wealthy, {contact.address.join(", ")}. Email {mail} or call{" "}
          <a className="link" href={contact.tel}>
            {contact.phone}
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PrivacyRoute() {
  return (
    <LegalPage
      eyebrow="Privacy policy"
      title={
        <>
          <span>Your details,</span> and what we do with them.
        </>
      }
      lede="What we collect, why we need it and how to have it changed or deleted."
      updated="16 December 2026"
      sections={sections}
    />
  );
}
