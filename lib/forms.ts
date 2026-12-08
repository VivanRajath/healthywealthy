/*
  Sends a form to the site's Worker (/api/form), which checks it and saves it to the Google Sheet.
  Returns ok, or a message to show and (when the server points at one) the field to fix.
*/
export type FormResult =
  | { ok: true; emailed?: boolean; mode?: "link" | "confirm"; again?: boolean; start?: number; remindAt?: number; className?: string }
  | { ok: false; error: string; field?: string };

const FALLBACK = "We could not save this just now. Please try again in a minute, or message us on WhatsApp.";

export async function sendForm(type: "registration" | "enquiry" | "booking", data: Record<string, unknown>, website = ""): Promise<FormResult> {
  try {
    const r = await fetch("/api/form", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, data, website }),
    });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown> & { ok?: boolean; error?: string; field?: string };
    if (r.ok && j.ok) return { ...(j as object), ok: true } as FormResult;
    // Field problems and rate limits come back with a message meant for the visitor.
    if (r.status === 422 || r.status === 429) return { ok: false, error: j.error || FALLBACK, field: j.field };
    return { ok: false, error: FALLBACK };
  } catch {
    return { ok: false, error: FALLBACK };
  }
}
