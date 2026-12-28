import { contact } from "@/lib/contact";

/*
  WhatsApp button that stays in the bottom right corner of every page.
  Logo: Simple Icons (CC0, via Iconify), coloured white.
*/
export function WhatsAppFloat() {
  return (
    <a className="wa-float" href={contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <span className="wa-float__label" aria-hidden>
        Chat on WhatsApp
      </span>
      <span className="wa-float__icon" aria-hidden>
        <img src="/brand/whatsapp.svg" alt="" width={28} height={28} />
      </span>
    </a>
  );
}
