# Forms to Google Sheets, with reply emails

The website's three forms save into one Google Sheet:

| Tab (sheet) | Filled by | Columns |
| --- | --- | --- |
| 1. **Launch registrations** | `/registration` page | Submitted (IST), Name, Gender, Mobile, WhatsApp, Email, Date of birth, Place, Email sent |
| 2. **Enquiries** | Enquiry form on the home page | Submitted (IST), Name, Mobile, Email, Interested in, Message, Email sent |
| 3. **Join popup** | "Join the 1% club" popup | Submitted (IST), Name, Mobile, Email, Date of birth, Email sent |

Each person who gives an email gets a reply from **contact@healthywealthy.club** with the club banner (`public/brand/email-banner.png`).

How it flows: browser → `/api/form` on the site's Cloudflare Worker (checks every field, rate limit, spam trap) → this Apps Script (with a shared secret) → Sheet + email. The script's address and secret live only in Cloudflare as secrets, never in the code.

## One-time setup (about 10 minutes)

**1. Make the sheet**

Sign in to the Google account that will own the forms (a personal Gmail works best: Workspace accounts can block public web apps) and create a new Google Sheet, for example "Healthy Wealthy, website forms".

> Replies come from the account running the script. To send them as contact@healthywealthy.club, add that address in this Gmail under Settings > Accounts > "Send mail as" (Gmail emails a code to contact@ to confirm). The script then uses it automatically; replies always go back to contact@ either way.

**2. Add the script from inside the sheet**

In the sheet: **Extensions > Apps Script** (this attaches the script to the sheet). Delete what is there, paste the whole of `google/forms.gs`, and save.

> If you made the script separately at script.google.com instead, also add a Script property `SHEET_ID` with the sheet's ID (the long part of its address between `/d/` and `/edit`).

**3. Set the secret**

In Apps Script: **Project Settings (gear) > Script properties > Add property**
- Property: `FORM_SECRET`
- Value: the `FORM_SECRET` value from the project's `.env` file (or a new long random string; then update `.env` and upload it, step 6).

**4. Create the tabs and test the email**

In the editor, choose `setupSheets` in the function menu and press **Run**. Google asks for permission the first time (Sheets and Gmail): allow it. Then run `sendTestEmails` and check the inbox: two emails should arrive from contact@healthywealthy.club.

**5. Deploy as a web app**

**Deploy > New deployment > Select type: Web app**
- Execute as: **Me (contact@healthywealthy.club)**
- Who has access: **Anyone**

Deploy and copy the **Web app URL** (it ends in `/exec`). "Anyone" is needed so the Worker can reach it; the secret stops anyone else from writing to the sheet.

**6. Give the URL and secret to the website**

From the project folder (signed in to Cloudflare with `npx wrangler login`):

```
npx wrangler secret put SHEETS_URL     # paste the /exec URL
npx wrangler secret put FORM_SECRET    # paste the same secret as step 3
```

Easier: keep both in the project's `.env` file (not committed; `.env.example` shows the format) and upload them together with `npx wrangler secret bulk .env`.

Or in the Cloudflare dashboard: Workers > healthywealthy > Settings > Variables and Secrets > add both as **Secret**. They apply straight away; no redeploy needed.

## Using the sheet day to day

- **Where entries land:** each form adds a new row at the bottom of its own tab: **Launch registrations**, **Enquiries**, **Join popup**. Newest is last. Times are India time.
- **Do not rename the tabs or edit row 1** (the headings). The script finds the tabs by name and writes the columns in a fixed order. Adding your own columns to the right of the last heading is fine.
- **Do not sort the whole sheet while people are registering.** To see newest first, use a filter view instead: Data > Filter views > Create new filter view, then sort by "Submitted (IST)" Z to A. A filter view only changes what you see, not the data.
- **Find someone:** Ctrl+F (Cmd+F on Mac) and search the name, mobile or email.
- **Count registrations:** click column C (Name); the count shows at the bottom right of the sheet.
- **Email sent column:** "yes" = the reply went out. "failed" = it did not (usually the daily Gmail limit); the person is still registered, so contact them on WhatsApp. "no email given" = enquiries without an email.
- **WhatsApp a member:** the WhatsApp column holds 10 digits. To open a chat, use https://wa.me/91 followed by the number, for example https://wa.me/919513012911.
- **Share with the team:** Share button (top right) > add their Google emails as **Viewer** (or Editor only for people who must change data). The sheet holds personal data (phone, email, date of birth): share only with people who need it, never "Anyone with the link".
- **Download:** File > Download > Microsoft Excel (.xlsx) or CSV, for a backup or to import into a CRM.
- **Spam or test rows:** right-click the row number > Delete row. Deleting old rows does not affect new ones.
- **Something stopped arriving?** In Apps Script, open Executions (left menu, clock icon) to see each submission and any error. The website also keeps working: visitors see a "try again or WhatsApp us" message rather than losing their details silently.

## Classes: timetable, bookings and reminders

The class booking system uses a second script file, `google/classes.gs`, in the same Apps Script project.

**Setup (once):**
1. In Apps Script, click **+** next to Files > **Script**, name it `classes`, paste in all of `google/classes.gs`, and save. Also paste the latest `google/forms.gs` over the old one (it now passes class requests to `classes.gs`).
2. Optional, to keep classes in their own spreadsheet: make a new Google Sheet, copy its ID (the long part of its address between `/d/` and `/edit`), and in Apps Script go to **Project Settings > Script properties > Add property**: `CLASSES_SHEET_ID` = that ID. The forms keep using the original spreadsheet.
3. Choose **setupClasses** in the function menu and press **Run**. It adds six tabs, with the current timetable filled in.
4. In the **Classes** tab, paste each class's **Google Meet link**, and the teacher's name if you want it in emails.
5. **Deploy > Manage deployments >** pencil > **Version: New version** > **Deploy**.
6. To check for mistakes, run **checkTimetable** in Apps Script and read the Execution log (or, with everything in one spreadsheet, use the **Healthy Wealthy** menu in the sheet).

**Tabs you edit** (changes reach the website and emails within about 2 minutes):

**Instant updates:** `setupClasses` also turns on an edit trigger for the class spreadsheet. Any change in the Classes, Schedule or Cancellations tab is sent to the website straight away (Google Sheets saves as you type, there is no Save button), and shows for visitors within about 30 seconds. If Google asks for permission to "run when you are not present" or "connect to an external service", allow it. To send the timetable by hand, run **pushTimetable**. **Leaderboard tabs** can be edited by hand too: the website shows both tabs as typed within about 30 seconds (sorted by the board's rules, first name and last initial only). Tick **Manual (keep as typed)** on a row to keep it at 9 pm; unticked rows are worked out again from attendance at 9 pm. A row with the same email (or, with no email, the same name) as a real member replaces that member. To send the leaderboards by hand, run **pushBoard**. The 5-minute reminders and the 9 pm nightly email and leaderboard run as before.

| Tab | What to do |
| --- | --- |
| Classes | One row per class. **Status**: Active or Paused. Paused hides the class on the site, stops new bookings and emails anyone already booked. Its old rows stay, greyed out. **Meet link**: change it any time; links already emailed follow the change. **Teacher**, **Summary** and **Image link** show on the website (next class card, schedule, class tiles) within about 2 minutes. Image link: any https image, or a Google Drive file shared as "Anyone with the link". Leave blank to use the class photo. |
| Schedule | One row per class time. **Days**: `Daily`, `Mon to Sat`, `Tue, Thu, Sat`, `Weekdays` or `Weekends`. **Time**: 24 hour India time, like `05:30` or `17:15`. Moving a time emails people booked on the old time. |
| Cancellations | One row per day off: date, class ID (or `All`), and a reason that goes in the email. |

**Tabs the website fills in (look, don't edit):** Class bookings (status goes Booked, Link sent, Reminded, Joined, or Cancelled), Nightly schedule (who gets the 5:00 am morning email), Class reminders (who gets the link before every session of one class), Attendance (everyone who opened a join link: date, time, class, teacher, name, email, phone; the source for the leaderboard), one "Yoga and Meditation attendance", "Gratitude attendance" and so on tab per class (one per class in the Classes tab: adding a class makes its tab, and removing a class deletes its tab if it is still empty; or run Healthy Wealthy > Update the class attendance tabs), Leaderboard (month) and Leaderboard (all time) (rewritten every night at 9 pm from Attendance; the website shows the top 10 with first name, last initial and city only), Email log (every email, and whether it was sent).

**Adding a new class:** the class IDs with a page on the website are yoga-meditation, gratitude, hooponopono, visualization and water-therapy (they are also listed at the top of `classes.gs` as WEBSITE_PAGES, and **checkTimetable** warns about any other Active class). To add one, put it in Classes and Schedule and it can be booked straight away from the class times, but a new class also needs a page on the website with its photos and description. Send the details to the developer for that. Run **Update the class dropdowns** after adding one.

**Google Meet limit:** on a free Google account, group calls end at 60 minutes. The morning sessions are 15 to 30 minutes, so this only matters if a class is made longer.

**The morning routine (from 1 January 2027):** Google Meet ends free calls at 60 minutes, so the morning runs on two Meet links.

| Time (IST) | What | In the sheet |
| --- | --- | --- |
| 5:00 | Morning email: a quote and the day's Join links, to everyone who ticked the daily email | Quotes tab (one quote a day, in order, then it starts again) |
| 5:00 to 5:30 | Wake up, fresh up | Not in the sheet (fixed on the website) |
| 5:30 to 6:00 | Yoga and Meditation, every day, **Meet link 1** | `yoga-meditation`, Daily, `05:30`, 30 min |
| 6:00 to 6:10 | Break | Not in the sheet |
| 6:10 to 6:25 | The day's session, **Meet link 2**: Gratitude, Ho'oponopono, Visualization or Water therapy (one per day) | `gratitude`, `hooponopono`, `visualization`, `water-therapy` at `06:10`; fill in **Days** for each, for example Gratitude `Mon, Fri` |
| 6:25 to 6:55 | Stock market trading awareness, on Meet link 2 | Not in the sheet (shown on the website) |

Paste Meet link 2 in all four of the day's-session rows in Classes. A day with no session at 6:10 shows "Today's session" on the website until one is set. Members can book one session, tick "the link before every <class>", or tick the 5:00 am email to get every link each morning (one email a day; the old 9 pm schedule email is replaced by it, and the "Nightly schedule" tab now lists who gets the 5:00 am email).

**Adding a new class:** the class IDs with a page on the website are yoga, meditation, gratitude, hooponopono, visualization and water-therapy (they are also listed at the top of `classes.gs` as WEBSITE_PAGES, and **checkTimetable** warns about any other Active class). To add one, put it in Classes and Schedule and it can be booked straight away from the class times, but a new class also needs a page on the website with its photos and description. Send the details to the developer for that. Run **Update the class dropdowns** after adding one.

**Google Meet limit:** on a free Google account, group calls end at 60 minutes. The morning sessions are 15 to 30 minutes, so this only matters if a class is made longer.

**The morning routine (from 1 January 2027):**

| Time (IST) | What | In the sheet |
| --- | --- | --- |
| 5:00 | Wake up | Not in the sheet (fixed on the website) |
| 5:00 to 5:30 | Fresh up | Not in the sheet (fixed on the website) |
| 5:30 to 6:00 | Yoga, every day | `yoga`, Daily, `05:30`, 30 min |
| 6:00 to 6:15 | Meditation, every day | `meditation`, Daily, `06:00`, 15 min |
| 6:15 to 6:30 | Pick one: Gratitude, Ho'oponopono, Visualization or Water therapy | `gratitude`, `hooponopono`, `visualization`, `water-therapy`, each Daily, `06:15`, 15 min |
| 6:30 to 7:00 | Stock market trading awareness | Not in the sheet (shown on the website, not booked) |

Every class with the same time on the same day shows on the website as "Choose one", and each member books the one they want. To run only one of the four on a day, give it its own row with that day (for example `gratitude`, `Mon`, `06:15`) instead of `Daily`; the website then shows just that one. To stop one for a while, set its Status to Paused.

## Changing the script later

After editing the script: **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The URL stays the same.

## Limits

- Gmail sends up to about 1,500 emails a day from a Google Workspace account (about 100 a day from a free Gmail account). Entries are always saved to the sheet even if the daily email limit is reached; the "Email sent" column then says "failed".
- Each visitor can submit at most 6 forms a minute.
