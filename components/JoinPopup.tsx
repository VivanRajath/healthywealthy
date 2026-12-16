"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, User, Phone, Mail, CalendarDays, CircleCheck } from "lucide-react";
import { sendForm } from "@/lib/forms";
import { Orb } from "./SButton";
import { DobPicker } from "./DobPicker";

/*
  "Join the 1% club": opens once the visitor has scrolled down past the hero.
  It asks for name, phone, email and date of birth. Closing it keeps it away for a week;
  joining keeps it away for good (per browser).

  Saved to the "Join popup" sheet (lib/forms.ts, worker/index.js, google/forms.gs).
*/

const KEY = "hw-join";
const WEEK = 7 * 24 * 60 * 60 * 1000;

type Field = "name" | "phone" | "email" | "dob";
type Errors = Partial<Record<Field, string>>;

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const write = (v: string) => {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
};

// Should the popup stay away? Joined: always. Closed: for a week.
const snoozed = () => {
  const v = read();
  if (!v) return false;
  if (v === "joined") return true;
  const t = Number(v);
  return Number.isFinite(t) && Date.now() - t < WEEK;
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function JoinPopup() {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<string | null>(null);
  const [mailed, setMailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (snoozed()) return;
    let shown = false;
    const onScroll = () => {
      // Past the hero, and not while the visitor is already at the enquiry form.
      if (shown || window.scrollY < window.innerHeight * 0.9) return;
      const join = document.getElementById("join");
      if (join) {
        const r = join.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      shown = true;
      setOpen(true);
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = (v: boolean) => {
    if (v) return;
    setOpen(false);
    if (!sent) write(String(Date.now()));
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    const phone = String(f.get("phone") || "").replace(/\D/g, "");
    const email = String(f.get("email") || "").trim();
    const dob = String(f.get("dob") || "");
    const next: Errors = {};
    if (!name) next.name = "Enter your name.";
    if (phone.length < 10 || phone.length > 13) next.phone = "Enter a 10 digit mobile number.";
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email, for example you@example.com.";
    if (!dob) next.dob = "Choose the day, month and year you were born.";
    else if (dob > today() || dob < "1900-01-01") next.dob = "Check the date of birth.";
    setErrors(next);
    const first = (["name", "phone", "email", "dob"] as const).find((k) => next[k]);
    const el = e.currentTarget;
    if (first) {
      (first === "dob" ? document.getElementById("jp-dob") : (el.elements.namedItem(first) as HTMLElement | null))?.focus();
      return;
    }
    setFail("");
    setBusy(true);
    const res = await sendForm("registration", { source: "Join popup", name, phone, whatsappSame: true, email, dob }, String(f.get("website") || ""));
    setBusy(false);
    if (!res.ok) {
      if (res.field && ["name", "phone", "email", "dob"].includes(res.field)) {
        setErrors({ [res.field]: res.error });
        (el.elements.namedItem(res.field) as HTMLElement | null)?.focus();
      } else setFail(res.error);
      return;
    }
    write("joined");
    setMailed(!!res.emailed);
    setSent(name.split(" ")[0]);
  }

  const field = (k: Field, label: string, Icon: typeof User, input: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className={`bm__field jp__field${errors[k] ? " has-error" : ""}`}>
      <span>{label}</span>
      <span className="bm__input">
        <Icon size={16} aria-hidden />
        <input name={k} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `jp-e-${k}` : undefined} {...input} />
      </span>
      {errors[k] && (
        <em id={`jp-e-${k}`} role="alert">
          {errors[k]}
        </em>
      )}
    </label>
  );

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="bm" />
        <Dialog.Content
          className="bm__panel jp"
          aria-describedby="jp-lead"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (form.current?.elements.namedItem("name") as HTMLElement | null)?.focus();
          }}
        >
          <Dialog.Close className="bm__close" aria-label="Close">
            <X size={18} />
          </Dialog.Close>

          {sent ? (
            <div className="bm__done" role="status">
              <CircleCheck size={40} strokeWidth={1.4} aria-hidden />
              <Dialog.Title className="bm__title">Welcome, {sent}.</Dialog.Title>
              <p id="jp-lead">You are in the 1% club. {mailed && "We have emailed you a welcome, and "}{mailed ? "we" : "We"} will be in touch within one working day with how to join the sessions.</p>
              {mailed && <p className="reg__spam">Not in your inbox? Check your Spam or Promotions folder.</p>}
              <Dialog.Close className="btn btn--ghost bm__btn">Done</Dialog.Close>
            </div>
          ) : (
            <form ref={form} onSubmit={submit} noValidate>
              <span className="bm__eyebrow">Free to join</span>
              <Dialog.Title className="bm__title">Join the 1% club</Dialog.Title>
              <p className="bm__when" id="jp-lead">
                Get better by 1% every day. Leave your details and we will send you everything you need to start.
              </p>
              <div className="jp__grid">
                {field("name", "Name", User, { autoComplete: "name", placeholder: "Your name" })}
                {field("phone", "Phone", Phone, { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "10 digit number" })}
                {field("email", "Email", Mail, { type: "email", inputMode: "email", autoComplete: "email", placeholder: "you@example.com" })}
                <div className={`bm__field jp__field jp__field--wide${errors.dob ? " has-error" : ""}`}>
                  <span id="jp-dob-label">Date of birth</span>
                  <span className="bm__input">
                    <CalendarDays size={16} aria-hidden />
                    <DobPicker
                      id="jp-dob"
                      className="dob--bare"
                      invalid={!!errors.dob}
                      describedBy={errors.dob ? "jp-e-dob" : undefined}
                      onChange={() => errors.dob && setErrors((e) => ({ ...e, dob: undefined }))}
                    />
                  </span>
                  {errors.dob && (
                    <em id="jp-e-dob" role="alert">
                      {errors.dob}
                    </em>
                  )}
                </div>
              </div>
              <input className="reg__hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
              {fail && (
                <p className="err reg__fail" role="alert" style={{ marginTop: 16 }}>
                  {fail}
                </p>
              )}
              <button type="submit" className="btn btn--orb bm__btn" disabled={busy} aria-busy={busy}>
                {busy ? "Joining..." : "Join the club"} <Orb />
              </button>
              <p className="bm__fine">We only use these details to contact you about the club. By joining you agree to our <a className="link" href="/terms/" target="_blank" rel="noopener">terms of use</a> and <a className="link" href="/privacy/" target="_blank" rel="noopener">privacy policy</a>.</p>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
