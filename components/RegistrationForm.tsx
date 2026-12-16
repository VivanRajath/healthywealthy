"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, LoaderCircle, MessageCircle } from "lucide-react";
import { ease } from "./Motion";
import { Orb } from "./SButton";
import { sendForm } from "@/lib/forms";
import { contact } from "@/lib/contact";
import { DobPicker } from "./DobPicker";

/*
  Launch day registration (/registration). Saved to the "Launch registrations" sheet, and the
  person gets a welcome email from contact@healthywealthy.club (google/forms.gs).
*/

type Field = "name" | "gender" | "phone" | "whatsapp" | "email" | "dob" | "place" | "consent";
type Errors = Partial<Record<Field, string>>;
const order: Field[] = ["name", "gender", "phone", "whatsapp", "email", "dob", "place", "consent"];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const digits = (v: string) => {
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};
const mobileOk = (v: string) => /^[6-9]\d{9}$/.test(digits(v));

export function RegistrationForm() {
  const [gender, setGender] = useState("");
  const [same, setSame] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [done, setDone] = useState<{ name: string; email: string; emailed: boolean } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const focus = (k: Field) => {
    const el = form.current?.querySelector<HTMLElement>(`[data-f="${k}"]`);
    el?.focus();
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    const name = v("name"), phone = v("phone"), whatsapp = v("whatsapp"), email = v("email"), dob = v("dob"), place = v("place");
    const next: Errors = {};
    if (name.length < 2) next.name = "Enter your full name.";
    if (!gender) next.gender = "Choose an option.";
    if (!mobileOk(phone)) next.phone = "Enter a 10 digit mobile number.";
    if (same === null) next.whatsapp = "Tell us if this is also your WhatsApp number.";
    else if (!same && !mobileOk(whatsapp)) next.whatsapp = "Enter your 10 digit WhatsApp number.";
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) next.email = "Enter a valid email, for example you@example.com.";
    if (!dob) next.dob = "Choose the day, month and year you were born.";
    else if (dob > today() || dob < "1900-01-01") next.dob = "Check the date of birth.";
    if (place.length < 2) next.place = "Enter your city or area.";
    if (!f.get("consent")) next.consent = "Tick the box so we can contact you.";
    setErrors(next);
    setFail("");
    const first = order.find((k) => next[k]);
    if (first) return focus(first);

    setBusy(true);
    const res = await sendForm(
      "registration",
      {
        source: "Registration page",
        name,
        gender,
        phone: digits(phone),
        whatsappSame: same,
        whatsapp: same ? digits(phone) : digits(whatsapp),
        email,
        dob,
        place,
        consent: true,
      },
      v("website")
    );
    setBusy(false);
    if (res.ok) {
      setDone({ name: name.split(" ")[0], email, emailed: !!res.emailed });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (res.field && order.includes(res.field as Field)) {
      setErrors({ [res.field]: res.error });
      focus(res.field as Field);
    } else setFail(res.error);
  }

  const clear = (k?: string | null) => {
    if (k && errors[k as Field]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const err = (k: Field) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `r-e-${k}` } : {});
  const msg = (k: Field) =>
    errors[k] && (
      <p className="err" id={`r-e-${k}`}>
        {errors[k]}
      </p>
    );

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done ? (
        <motion.div key="done" className="form form--done reg__done" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
          <CircleCheck size={44} strokeWidth={1.3} aria-hidden />
          <h2>You are registered, {done.name}.</h2>
          <p>
            Welcome to 1% Daily Healthy Wealthy.{" "}
            {done.emailed ? (
              <>
                We have sent a confirmation to <b>{done.email}</b>.
              </>
            ) : (
              "Your details are saved."
            )}{" "}
            Sessions are live every morning at 5:30 am, and we will share the session link with you on WhatsApp.
          </p>
          {done.emailed && <p className="reg__spam">Not in your inbox in a few minutes? Check your Spam or Promotions folder and mark it &ldquo;Not spam&rdquo;.</p>}
          <a className="btn btn--ghost" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={16} aria-hidden /> Message us on WhatsApp
          </a>
        </motion.div>
      ) : (
        <motion.form key="form" ref={form} className="form reg__form" noValidate onSubmit={submit}
          onChange={(e) => {
            const t = e.target as unknown as HTMLInputElement;
            clear(t.dataset.f || t.name);
          }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="field field--wide">
            <label htmlFor="r-name">Full name</label>
            <input id="r-name" data-f="name" name="name" autoComplete="name" placeholder="Your full name" {...err("name")} />
            {msg("name")}
          </div>

          <fieldset className="field field--wide reg__choice" {...err("gender")}>
            <legend>Gender</legend>
            <div className="interest" role="radiogroup" aria-label="Gender">
              {["Male", "Female", "Others"].map((g, i) => (
                <button
                  type="button"
                  key={g}
                  role="radio"
                  data-f={i === 0 ? "gender" : undefined}
                  aria-checked={gender === g}
                  className={gender === g ? "is-on" : ""}
                  onClick={() => (setGender(g), clear("gender"))}
                >
                  {g}
                </button>
              ))}
            </div>
            {msg("gender")}
          </fieldset>

          <div className="field field--wide">
            <label htmlFor="r-phone">Mobile number</label>
            <input id="r-phone" data-f="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="10 digit number" {...err("phone")} />
            {msg("phone")}
          </div>

          <fieldset className="field field--wide reg__choice">
            <legend>Is this also your WhatsApp number?</legend>
            <div className="interest" role="radiogroup" aria-label="Is this also your WhatsApp number?">
              {[
                ["Yes", true],
                ["No, I use another number", false],
              ].map(([label, val], i) => (
                <button
                  type="button"
                  key={String(label)}
                  role="radio"
                  data-f={i === 0 && same !== false ? "whatsapp" : undefined}
                  aria-checked={same === val}
                  className={same === val ? "is-on" : ""}
                  onClick={() => (setSame(val as boolean), clear("whatsapp"))}
                >
                  {label}
                </button>
              ))}
            </div>
            {same !== false && msg("whatsapp")}
          </fieldset>

          {same === false && (
            <div className="field field--wide">
              <label htmlFor="r-wa">WhatsApp number</label>
              <input id="r-wa" data-f="whatsapp" name="whatsapp" type="tel" inputMode="tel" placeholder="10 digit WhatsApp number" autoFocus {...err("whatsapp")} />
              {msg("whatsapp")}
            </div>
          )}

          <div className="field field--wide">
            <label htmlFor="r-email">Email</label>
            <input id="r-email" data-f="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...err("email")} />
            {msg("email")}
          </div>

          <div className="field field--wide">
            <label id="r-dob-label" htmlFor="r-dob">
              Date of birth
            </label>
            <DobPicker id="r-dob" invalid={!!errors.dob} describedBy={errors.dob ? "r-e-dob" : undefined} onChange={() => clear("dob")} />
            {msg("dob")}
          </div>

          <div className="field field--wide">
            <label htmlFor="r-place">Place</label>
            <input id="r-place" data-f="place" name="place" autoComplete="address-level2" placeholder="City or area" {...err("place")} />
            {msg("place")}
          </div>

          {/* Left empty by people; bots tend to fill it. */}
          <input className="reg__hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />

          <label className="consent">
            <input type="checkbox" data-f="consent" name="consent" {...err("consent")} />
            <span>I agree to be contacted by phone, WhatsApp or email about the club, and for my details to be stored for this. I have read the <a className="link" href="/privacy/" target="_blank" rel="noopener">privacy policy</a> and <a className="link" href="/terms/" target="_blank" rel="noopener">terms of use</a>.</span>
          </label>
          {errors.consent && (
            <p className="err err--wide" id="r-e-consent">
              {errors.consent}
            </p>
          )}

          {fail && (
            <p className="err err--wide reg__fail" role="alert">
              {fail}{" "}
              <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp {contact.phone}
              </a>
            </p>
          )}

          <button className="btn btn--orb btn--full" type="submit" disabled={busy} aria-busy={busy}>
            {busy ? (
              <>
                Registering <LoaderCircle size={18} className="lookup__spin" aria-hidden />
              </>
            ) : (
              <>
                Register <Orb />
              </>
            )}
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
