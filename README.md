# 1% Daily Healthy Wealthy

## Branch `second-design`

This branch carries the second design the client approved (the original single-file mock is in `design-reference/`), merged with the first design's content and features. `main` keeps the first design untouched.

- Look: dark editorial, Instrument Serif and Instrument Sans, JetBrains Mono for numbers. Health is the sunrise orange `#ff8f52`, Wealth is mint `#58e0a4`. Tokens live in `app/globals.css`.
- From the new design: particle hero that forms the yoga figure or the 1% curve (`Hero.tsx`), pinned 1% chart (`OnePercent.tsx`), phone that opens the site and turns sideways to play a video (`FoldPhone.tsx`, placeholder clip from Mixkit, swap `video` for the client's own), session countdown, closing dot field, big 1% footer word. Styles in `app/site.css`.
- Inside the habit (`Services.tsx`, `app/services.css`): a row of portrait photos folds into one sticky frame, a dark panel rises behind the Health parts and paper returns for the Wealth parts, and each part's photo wipes up as its article arrives. It replaces the rocket and heart scene.
- Join popup (`JoinPopup.tsx`): "Join the 1% club" opens once the visitor scrolls past the hero and asks for name, phone, email and date of birth. Closing it hides it for a week, joining hides it for good. Client side validation only, like the enquiry form: connect it to a form service or CRM.
- Health and Wealth are split: the side (from the nav switch, Health by default) decides which sections show (`only-health` / `only-wealth` in `app/globals.css`), and the phone story and video, Inside the habit parts, FAQ and member quotes follow it.
- Pages: About us (`/about`, `AboutPage.tsx`) and Services (`/services`, `ServicesPage.tsx`), styled in `app/pages.css`.
- Stock lookup (`StockSearch.tsx`) in the Wealth terminal: search any NSE or BSE stock and see its price. It uses `/api/search` and `/api/quote` in `worker/index.js`, which only serve .NS and .BO listings. It replaced the copy-trading panel, since a static site cannot copy trades.
- The live session time is 5:30 am IST everywhere (hero, countdown, phone, FAQ, yoga class). Testimonials are lorem ipsum placeholders until real member quotes arrive.
- Kept from the first design: the site-wide Health or Wealth switch, live NSE and BSE ticker and terminal, class pages and booking, leaderboard month and all time, multi-select enquiry form, full FAQ and footer risk disclosure. Restyled in `app/dark.css`.
- Compliance: the 1% chart is labelled as habit arithmetic, not a return forecast; the phone's example account shows no profit figure.

The notes below describe the first design and still apply to the kept parts.

---

Next.js 16 static site for Cloudflare Pages. Health side uses teal `#1c8696`, Wealth side uses green `#22540e`. Fonts: Fraunces (headings) and Manrope (body).

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to ./out
npm start          # serves ./out
```

## Page structure (from the client brief)

1. Hero: "1% better, every day." with Explore now and Book now. Scroll morphs the photo into a data card.
2. About: statement plus a sticky scroll list, then the Health and Wealth tabs (`components/Tabs.tsx`, copy in `lib/content.ts`).
3. 30 day challenge: monthly theme, streak calendar, leaderboard (month and all time), past winners (`components/Challenge.tsx`).
4. Growth infographic with no numbers (`components/Growth.tsx`).
5. Markets: ticker tape and copy-trading terminal (`components/Markets.tsx`, `components/TickerTape.tsx`).
6. Testimonials slider (`components/Testimonials.tsx`).
7. FAQ accordion with filters (`components/Faq.tsx`).
8. Enquiry form and social links (`components/Enquiry.tsx`).
9. Footer with full risk disclosure (`components/Sections.tsx`).

## Responsive scale

Every px length in `app/*.css` is written as `calc(Npx * var(--k))`. `--k` is 1 up to 1679px and steps up for large screens (1.12 at 1680, 1.28 at 1920, 1.45 at 2160, 1.7 at 2560, 2.1 at 3200, 2.5 at 3840), so the whole design scales in proportion on wide monitors and TVs. Write new lengths the same way. Hairlines under 4px, borders and shadows are left unscaled. Phone and tablet layouts use the max-width media queries in each stylesheet.

## The story rocket

There is one rocket for the whole site (`components/StoryRocket.tsx`), drawn as an original six part SVG in `components/Rocket.tsx`.

Sections place invisible docks with `<RocketAnchor id=... />`. As you scroll, the rocket flies between the docks on either side of the middle of the screen, easing in size and angle and tilting into the direction of travel. A dock can:

- `hold` the rocket for a scroll range (pinned sections),
- follow a moving element (the hero graph, the growth curve, the lift off),
- set a `rotate` angle, show the `flame`, or `explode` the rocket into parts.

Current docks, in order: hero graph, hero card, About, Inside the rocket (opens part by part), Health and Wealth phone, challenge panel, growth curve, markets chart, testimonials, FAQ, enquiry lift off. To add a stop, drop a `RocketAnchor` into any section and size it with CSS (the box is the rocket's full drawing box, ratio 320 by 920). Styles live in `app/rocket.css`.

## Placeholders to replace before launch

- Website name, logo and final tagline (working name: 1% Daily Healthy Wealthy).
- Leaderboard names, streaks and winners: wire to real member data.
- Testimonials: real quotes with written consent. Avoid quotes about returns.
- Contact details and social links in `components/Enquiry.tsx` and `components/Sections.tsx`.
- Enquiry form has client side validation only. Connect it to a form service, CRM or a Cloudflare Worker.
- Market prices are simulated in `components/MarketProvider.tsx`. Replace with a licensed data feed.
- Photos are Unsplash placeholders.

## Compliance

The risk line lives in one place: `riskLine` in `lib/content.ts`. It appears under the Wealth tab, in the Markets notes, in the FAQ and in the footer. The 1% daily target appears only in the FAQ, as a target. Have the client confirm SEBI requirements (registration, advertising of returns, profit sharing) before launch.

## Deploy on Cloudflare Pages

1. Push this folder to a GitHub repo.
2. Cloudflare dashboard, Workers and Pages, Create, Pages, Connect to Git.
3. Framework preset: Next.js (Static HTML Export). Build command `npm run build`, output directory `out`.
4. Custom domains, add the GoDaddy domain.

## Point the GoDaddy domain to Cloudflare

1. Add the domain in Cloudflare (free plan). Cloudflare shows two nameservers.
2. GoDaddy, My Products, the domain, DNS, Nameservers, Change, "I'll use my own nameservers", paste the two Cloudflare nameservers.
3. Wait for propagation, then attach the domain to the Pages project.

## Security and load

- `public/_headers` sets security headers on every page: a Content-Security-Policy that only allows this site plus images.unsplash.com (photos) and assets.mixkit.co (videos), HSTS, no framing, nosniff, a strict referrer policy and a Permissions-Policy that turns off camera, microphone, location and payment. **If you add a photo, video or script from a new host, add that host to the policy or the browser will block it.** Hashed build files are cached for a year.
- `public/.well-known/security.txt` tells people how to report a security problem.
- The API in `worker/index.js` only answers GET and HEAD, rejects oversized query strings, only serves Indian listings (so it is not an open proxy) and is rate limited to 120 requests a minute per visitor (`ratelimits` in `wrangler.jsonc`). A normal open tab makes about 6 a minute.
- Load: pages and files are served from Cloudflare's edge in every region, which already balances visitors across data centres and scales on its own. Market data is cached at the edge, visitors asking for the same thing at once share one upstream call, Yahoo's two hosts are balanced with a 5 second timeout and failover, and if Yahoo is down the last good prices (kept for a day) are served instead of an error.

## Launch

- The club launches on 6 December 2026. `lib/launch.ts` holds the date; "Day N" in the hero and the 30 day challenge are counted from it in India time, in the visitor's browser. Before launch the hero reads "Day 1 starts 6 December".
- Placeholder leaderboard streaks never exceed the days since launch. Past winners show "The first winner is announced in January 2027" until entries are added to `winners` in `components/Challenge.tsx`. The challenge theme label ("December theme") is set by hand there too.
- Pages: `/blogs` (empty for now) and a custom 404 page (`app/not-found.tsx`, exported as `404.html`, which Cloudflare serves for unknown URLs).

## Forms and Google Sheets

- `/registration` (launch day registration, not in the menu, hidden from search; `/resgitration` redirects to it), the Join popup and the enquiry form all post to `/api/form` on the Worker. The Worker checks every field, blocks other sites and spam, rate limits (6 a minute per visitor) and forwards to a Google Apps Script.
- The script (`google/forms.gs`) writes each form to its own sheet ("Launch registrations", "Enquiries", "Join popup") and emails a reply with a banner from contact@healthywealthy.club. Setup steps: `google/README.md`.
- Until the Worker secrets `SHEETS_URL` and `FORM_SECRET` are set, the forms show "We could not save this just now" with a WhatsApp link instead of pretending to send.
