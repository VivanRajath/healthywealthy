"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Mail, CircleCheck, User, Phone, MapPin, CalendarDays, LoaderCircle } from "lucide-react";
import { Orb } from "./SButton";
import { sendForm } from "@/lib/forms";
import { useTimetable } from "@/lib/useTimetable";
import { classOf, clock, relDay, startsIn, upcoming, type Session } from "@/lib/sessions";
import { contact } from "@/lib/contact";

/*
  Book a class: name, phone, email, place, which session, and "email me every morning at 5:00"
  (a quote and that day's join links). Within 30 minutes of the class (or during it) the join link is emailed
  straight away; otherwise a confirmation now and the link 30 minutes before.
  Server side: worker/classes.js.
*/

type Field = "name" | "phone" | "email" | "place" | "session";
type Errors = Partial<Record<Field, string>>;
const order: Field[] = ["session", "name", "phone", "email", "place"];

const istClock = (ms: number) => clock(new Date(ms + 330 * 60000).toISOString().slice(11, 16));

export function BookModal({ open, onClose, slug, session }: { open: boolean; onClose: () => void; slug: string; session?: string }) {
  const { t, now } = useTimetable();
  const cls = classOf(t, slug);
  const sessions = useMemo(() => upcoming(t, now, { slug }).slice(0, 14), [t, now, slug]);
  const [pick, setPick] = useState("");
  const [daily, setDaily] = useState(false);
  const [every, setEvery] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [done, setDone] = useState<null | { mode: "link" | "confirm"; again: boolean; emailed: boolean; email: string; s: Session; remindAt?: number; every: boolean }>(null);
  const form = useRef<HTMLFormElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // Each opening starts a fresh form, on the requested session or the next one.
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    setDone(null);
    setErrors({});
    setFail("");
    setPick(session || ""); // empty = follow the soonest session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // If the timetable changed after opening, fall back to the next session.
  const chosen = sessions.find((s) => s.key === pick) || sessions[0];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    const name = v("name"), phone = v("phone"), email = v("email"), place = v("place");
    const next: Errors = {};
    if (!chosen) next.session = "Choose a class time.";
    if (name.length < 2) next.name = "Enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))) next.phone = "Enter a 10 digit mobile number.";
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) next.email = "Enter a valid email, for example you@example.com.";
    if (place.length < 2) next.place = "Enter your city or area.";
    setErrors(next);
    setFail("");
    const first = order.find((k) => next[k]);
    if (first) return form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();

    setBusy(true);
    const res = await sendForm("booking", { slug, session: chosen!.key, name, phone, email, place, daily, every }, v("website"));
    setBusy(false);
    if (res.ok) {
      setDone({ mode: res.mode === "link" ? "link" : "confirm", again: !!res.again, emailed: res.emailed !== false, email, s: chosen!, remindAt: res.remindAt, every });
      return;
    }
    if (res.field && order.includes(res.field as Field)) {
      setErrors({ [res.field]: res.error });
      form.current?.querySelector<HTMLElement>(`[name="${res.field}"]`)?.focus();
    } else setFail(res.error);
  }

  const field = (k: Exclude<Field, "session">, label: string, Icon: typeof User, input: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className={`bm__field jp__field${errors[k] ? " has-error" : ""}`}>
      <span>{label}</span>
      <span className="bm__input">
        <Icon size={16} aria-hidden />
        <input
          name={k}
          aria-invalid={!!errors[k]}
          aria-describedby={errors[k] ? `bk-e-${k}` : undefined}
          onChange={() => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }))}
          {...input}
        />
      </span>
      {errors[k] && (
        <em id={`bk-e-${k}`} role="alert">
          {errors[k]}
        </em>
      )}
    </label>
  );

  const name = cls?.name || "this class";

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bm" />
        <Dialog.Content
          className="bm__panel jp bk"
          aria-describedby="bk-lead"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            form.current?.querySelector<HTMLElement>('[name="name"]')?.focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
        >
          <Dialog.Close className="bm__close" aria-label="Close booking">
            <X size={18} />
          </Dialog.Close>

          {done ? (
            <div className="bm__done" role="status">
              <CircleCheck size={40} strokeWidth={1.4} aria-hidden />
              <Dialog.Title className="bm__title">{done.mode === "link" && done.emailed ? "Your link is on its way." : done.again ? "You're already booked." : "You're booked."}</Dialog.Title>
              <p id="bk-lead">
                {!done.emailed ? (
                  <>
                    Your place in <strong>{name}</strong>, {relDay(done.s.date, now).toLowerCase()} at {clock(done.s.time)}, is saved, but we could not send
                    the email just now.{" "}
                    <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                      Message us on WhatsApp
                    </a>{" "}
                    and we will send you the join link.
                  </>
                ) : done.mode === "link" ? (
                  <>
                    We have emailed the join link for <strong>{name}</strong> to <strong>{done.email}</strong>.{" "}
                    {now >= done.s.start ? "The class is live, join now." : `It starts at ${clock(done.s.time)}.`}
                  </>
                ) : (
                  <>
                    {done.again ? "We have sent your confirmation again" : "Confirmation sent"} to <strong>{done.email}</strong> for <strong>{name}</strong>,{" "}
                    {relDay(done.s.date, now).toLowerCase()} at {clock(done.s.time)}. Your join link arrives at{" "}
                    <strong>{done.remindAt ? istClock(done.remindAt) : "30 minutes before"}</strong>, 30 minutes before the class.
                  </>
                )}
              </p>
              {done.every && <p>You will also get the link 30 minutes before every {name} class. Each email has a link to stop them.</p>}
              {done.emailed && <p className="reg__spam">Not in your inbox in a few minutes? Check your Spam or Promotions folder.</p>}
              <Dialog.Close className="btn btn--ghost bm__btn">Done</Dialog.Close>
            </div>
          ) : !cls || cls.status !== "Active" || !sessions.length ? (
            <div className="bm__done">
              <Dialog.Title className="bm__title">{cls && cls.status !== "Active" ? `${name} is paused for now.` : `No upcoming ${name} classes.`}</Dialog.Title>
              <p id="bk-lead">Please pick another class, or message us on WhatsApp and we will help.</p>
              <a className="btn btn--ghost bm__btn" href="/classes/" onClick={onClose}>
                See all classes
              </a>
            </div>
          ) : (
            <form ref={form} onSubmit={submit} noValidate>
              <span className="bm__eyebrow">Free for members</span>
              <Dialog.Title className="bm__title">Book {name}</Dialog.Title>
              <p className="bm__when" id="bk-lead">
                Live on Google Meet. We email you the join link{chosen && chosen.start - now <= 30 * 60000 ? " straight away" : " 30 minutes before the class"}.
              </p>

              <label className={`bm__field jp__field jp__field--wide${errors.session ? " has-error" : ""}`}>
                <span>Class time (IST)</span>
                <span className="bm__input">
                  <CalendarDays size={16} aria-hidden />
                  <select
                    name="session"
                    className="bk__select"
                    value={chosen?.key || ""}
                    onChange={(e) => {
                      setPick(e.target.value);
                      setErrors((x) => ({ ...x, session: undefined }));
                    }}
                    aria-invalid={!!errors.session}
                  >
                    {sessions.map((s) => {
                      const soon = startsIn(s, now);
                      return (
                        <option key={s.key} value={s.key}>
                          {relDay(s.date, now)}, {clock(s.time)}
                          {soon ? ` (${soon.toLowerCase()})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </span>
                {errors.session && <em role="alert">{errors.session}</em>}
              </label>

              <div className="jp__grid">
                {field("name", "Name", User, { autoComplete: "name", placeholder: "Your name" })}
                {field("phone", "Phone", Phone, { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "10 digit number" })}
                {field("email", "Email", Mail, { type: "email", inputMode: "email", autoComplete: "email", placeholder: "you@example.com" })}
                {field("place", "Place", MapPin, { autoComplete: "address-level2", placeholder: "City or area" })}
              </div>

              <label className="bk__daily">
                <input type="checkbox" checked={every} onChange={(e) => setEvery(e.target.checked)} />
                <span>Email me the link 30 minutes before every {name} class</span>
              </label>
              <label className="bk__daily bk__daily--next">
                <input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} />
                <span>Email me every morning at 5:00 am: a quote and all of today's session links</span>
              </label>

              <input className="reg__hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
              {fail && (
                <p className="err reg__fail" role="alert" style={{ marginTop: 14 }}>
                  {fail}{" "}
                  <a className="link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp {contact.phone}
                  </a>
                </p>
              )}
              <button type="submit" className="btn btn--orb bm__btn" disabled={busy} aria-busy={busy}>
                {busy ? (
                  <>
                    Booking <LoaderCircle size={18} className="lookup__spin" aria-hidden />
                  </>
                ) : (
                  <>
                    {chosen && chosen.start - now <= 30 * 60000 ? "Send me the link now" : "Book my spot"} <Orb />
                  </>
                )}
              </button>
              <p className="bm__fine">By booking you agree to be contacted about classes by email, phone or WhatsApp, and to our <a className="link" href="/terms/" target="_blank" rel="noopener">terms of use</a> and <a className="link" href="/privacy/" target="_blank" rel="noopener">privacy policy</a>.</p>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
