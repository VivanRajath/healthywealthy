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

## Changing the script later

After editing the script: **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The URL stays the same.

## Limits

- Gmail sends up to about 1,500 emails a day from a Google Workspace account (about 100 a day from a free Gmail account). Entries are always saved to the sheet even if the daily email limit is reached; the "Email sent" column then says "failed".
- Each visitor can submit at most 6 forms a minute.
