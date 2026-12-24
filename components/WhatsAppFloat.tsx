import { contact } from "@/lib/contact";

/*
  WhatsApp button that stays in the bottom right corner of every page.
  Logo: Simple Icons (CC0, via Iconify), coloured white. During the Christmas season it wears
  the same Santa hat as the club's logo (see components/Christmas.tsx).
*/
export function WhatsAppFloat() {
  return (
    <a className="wa-float" href={contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <span className="wa-float__label" aria-hidden>
        Chat on WhatsApp
      </span>
      <span className="wa-float__icon" aria-hidden>
        <img src="/brand/whatsapp.svg" alt="" width={28} height={28} />
        <img className="wa-float__hat xmas-only" src="/xmas/santa-hat.svg" alt="" width={34} height={34} />
      </span>
    </a>
  );
}
