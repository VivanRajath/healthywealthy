"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CircleCheck, Mail, MessageCircle, Phone } from "lucide-react";
import { ease } from "./Motion";
import { InstagramIcon } from "./InstagramIcon";
import { Orb } from "./SButton";
import { clamp, debounce, fitCanvas, onVisible, pointer, prefersReduced, trackPointer } from "@/lib/fx";
import { contact } from "@/lib/contact";
import { sendForm } from "@/lib/forms";

const interests = ["Daily yoga sessions", "Copy-trading", "30 day challenge", "Both health and wealth"];

/* Only the channels the club runs for now; add YouTube or others here when they start. */
const socials = [
  { label: "Instagram", icon: InstagramIcon, href: contact.instagram },
  { label: "WhatsApp", icon: MessageCircle, href: contact.whatsapp },
];

type Errors = Partial<Record<"name" | "phone" | "email" | "consent", string>>;

/* A field of dots behind the form: a slow wave along the bottom, lit around the cursor. */
function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const reduce = prefersReduced();
    trackPointer();
    let { ctx, w, h } = fitCanvas(c);
    let dots: number[] = [];
    let vis = false;
    let raf = 0;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const r = c.getBoundingClientRect(), mx = pointer.x - r.left, my = pointer.y - r.top, t = now / 1000;
      for (let i = 0; i < dots.length; i += 2) {
        const x = dots[i], y = dots[i + 1];
        const wave = reduce ? 0 : (Math.sin(x * 0.012 + t * 0.8) * 0.5 + 0.5) * clamp((y - h * 0.35) / (h * 0.65), 0, 1);
        const d = Math.hypot(x - mx, y - my), g = d < 180 ? 1 - d / 180 : 0;
        const a = 0.05 + wave * 0.12 + g * 0.6;
        ctx.fillStyle = g > wave * 0.3 ? `rgba(255,190,140,${a})` : `rgba(255,255,255,${a})`;
        const s = 1.2 + g * 1.6;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    };
    const size = () => {
      ({ ctx, w, h } = fitCanvas(c));
      dots = [];
      const sp = window.innerWidth < 760 ? 24 : 30;
      for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2; x < w; x += sp) dots.push(x, y);
      draw(performance.now());
    };
    const loop = (now: number) => {
      if (!vis) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    size();
    const onResize = debounce(size);
    window.addEventListener("resize", onResize);
    const stop = onVisible(c, (v) => {
      vis = v && !reduce;
      cancelAnimationFrame(raf);
      if (vis) raf = requestAnimationFrame(loop);
    });
    return () => {
      stop();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return <canvas className="closing__canvas" ref={ref} aria-hidden />;
}

export function Enquiry() {
  const [picked, setPicked] = useState<string[]>([interests[0]]);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<string | null>(null);
  const [mailed, setMailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    const phone = String(f.get("phone") || "").replace(/\D/g, "");
    const email = String(f.get("email") || "").trim();
    const next: Errors = {};
    if (!name) next.name = "Enter your name so we know who to reply to.";
    if (phone.length < 10 || phone.length > 13) next.phone = "Enter a 10 digit mobile number.";
    if (email && !/^\S+@\S+\.\S+$/.test(email)) next.email = "Check the email address, it looks incomplete.";
    if (!f.get("consent")) next.consent = "Tick the box so we can contact you.";
    setErrors(next);
    const first = (["name", "phone", "email", "consent"] as const).find((k) => next[k]);
    const el = e.currentTarget;
    if (first) {
      (el.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    // Saved to the "Enquiries" sheet; a reply goes to the email if one was given.
    setFail("");
    setBusy(true);
    const res = await sendForm(
      "enquiry",
      { name, phone, email, interests: picked, message: String(f.get("message") || ""), consent: true },
      String(f.get("website") || "")
    );
    setBusy(false);
    if (!res.ok) {
      if (res.field && ["name", "phone", "email", "consent"].includes(res.field)) {
        setErrors({ [res.field]: res.error });
        (el.elements.namedItem(res.field) as HTMLElement | null)?.focus();
      } else setFail(res.error);
      return;
    }
    setMailed(!!res.emailed);
    setSent(name.split(" ")[0]);
  }

  const toggle = (v: string) => setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
  const err = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `e-${k}` } : {});

  return (
    <section className="closing" id="join">
      <DotField />
      <span id="enquiry" className="anchor" aria-hidden />
      <div className="wrap join">
        <div>
          <p className="eyebrow eyebrow--sun">Join</p>
          <h2 className="h2 h2--xl">
            Start your first 1%
            <br />
            <span className="muted">tomorrow morning.</span>
          </h2>
          <p className="body">We reply within one working day.</p>
          <ul className="contacts">
            <li>
              <Phone size={16} aria-hidden />
              <a className="link" href={contact.tel}>
                {contact.phone}
              </a>
            </li>
            <li>
              <MessageCircle size={16} aria-hidden />
              <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp {contact.phone}
              </a>
            </li>
            <li>
              <Mail size={16} aria-hidden />
              <a className="link" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </li>
          </ul>
          <div className="socials">
            {socials.map((s) => {
              const Icon = s.icon;
              return (
                <a key={s.label} href={s.href} className="social" {...(s.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <Icon size={15} strokeWidth={1.8} aria-hidden />
                  {s.label}
                  <ArrowUpRight size={13} className="social__go" aria-hidden />
                </a>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div
              key="done"
              className="form form--done"
              role="status"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease }}
            >
              <CircleCheck size={40} strokeWidth={1.3} aria-hidden />
              <h3>Thanks, {sent}. Enquiry sent.</h3>
              <p>We will call or message you within one working day with the session link and next steps.</p>
              {mailed && <p className="reg__spam">We have also emailed you a copy. Not in your inbox? Check your Spam or Promotions folder.</p>}
              <button className="link" type="button" onClick={() => setSent(null)}>
                Send another enquiry
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" className="form" noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="field">
                <label htmlFor="f-name">Full name</label>
                <input id="f-name" name="name" autoComplete="name" placeholder="Your name" {...err("name")} />
                {errors.name && <p className="err" id="e-name">{errors.name}</p>}
              </div>
              <div className="field">
                <label htmlFor="f-phone">Mobile number</label>
                <input id="f-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="10 digit number" {...err("phone")} />
                {errors.phone && <p className="err" id="e-phone">{errors.phone}</p>}
              </div>
              <div className="field field--wide">
                <label htmlFor="f-email">Email (optional)</label>
                <input id="f-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" {...err("email")} />
                {errors.email && <p className="err" id="e-email">{errors.email}</p>}
              </div>
              <fieldset className="field interest">
                <legend>I am interested in</legend>
                {interests.map((v) => (
                  <button type="button" key={v} aria-pressed={picked.includes(v)} className={picked.includes(v) ? "is-on" : ""} onClick={() => toggle(v)}>
                    {v}
                  </button>
                ))}
              </fieldset>
              <div className="field field--wide">
                <label htmlFor="f-msg">Message (optional)</label>
                <textarea id="f-msg" name="message" rows={3} placeholder="Preferred session time, questions, anything else" />
              </div>
              <label className="consent">
                <input type="checkbox" name="consent" {...err("consent")} />
                <span>I agree to be contacted by phone, WhatsApp or email about my enquiry. See our <a className="link" href="/privacy/" target="_blank" rel="noopener">privacy policy</a>.</span>
              </label>
              {errors.consent && (
                <p className="err err--wide" id="e-consent">
                  {errors.consent}
                </p>
              )}
              <input className="reg__hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
              {fail && (
                <p className="err err--wide reg__fail" role="alert">
                  {fail}{" "}
                  <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp {contact.phone}
                  </a>
                </p>
              )}
              <button className="btn btn--orb btn--full" type="submit" disabled={busy} aria-busy={busy}>
                {busy ? "Sending..." : "Send enquiry"} <Orb />
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
