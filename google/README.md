# Forms to Google Sheets, with reply emails

The website's three forms save into one Google Sheet:

| Tab (sheet) | Filled by | Columns |
| --- | --- | --- |
| 1. **Registrations** | `/registration` page and the "Join the 1% club" popup (Source column says which) | Submitted (IST), Source, Name, Gender, Mobile, WhatsApp, Email, Date of birth, Place, Email sent |
| 2. **Enquiries** | Enquiry form on the home page | Submitted (IST), Name, Mobile, Email, Interested in, Message, Email sent |

Each person who gives an email gets a reply from **contact@healthywealthy.club** with the club banner (`public/brand/email-banner.png`).

How it flows: browser → `/api/form` on the site's Cloudflare Worker (checks every field, rate limit, spam trap) → this Apps Script (with a shared secret) → Sheet + email. The script's address and secret live only in Cloudflare as secrets, never in the code.

## One-time setup (about 10 minutes)

**1. Make the sheet as contact@healthywealthy.club**

Sign in to Google as **contact@healthywealthy.club** (so emails are sent from that address) and create a new Google Sheet, for example "Healthy Wealthy, website forms".

> If contact@healthywealthy.club is not a Google account: use the Gmail account that receives its mail, and first add contact@healthywealthy.club under Gmail Settings > Accounts > "Send mail as". The script then sends from that alias automatically.

**2. Add the script**

In the sheet: **Extensions > Apps Script**. Delete what is there, paste the whole of `google/forms.gs`, and save.

**3. Set the secret**

In Apps Script: **Project Settings (gear) > Script properties > Add property**
- Property: `FORM_SECRET`
- Value: a long random string (the site owner generates this; use the same value in step 6).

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

Or in the Cloudflare dashboard: Workers > healthywealthy > Settings > Variables and Secrets > add both as **Secret**. They apply straight away; no redeploy needed.

## Changing the script later

After editing the script: **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The URL stays the same.

## Limits

- Gmail sends up to about 1,500 emails a day from a Google Workspace account (about 100 a day from a free Gmail account). Entries are always saved to the sheet even if the daily email limit is reached; the "Email sent" column then says "failed".
- Each visitor can submit at most 6 forms a minute.
