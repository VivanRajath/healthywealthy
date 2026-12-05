/**
 * 1% Daily Healthy Wealthy: website forms -> Google Sheet + reply email.
 *
 * Paste this into Extensions > Apps Script of the club's Google Sheet, while signed in as
 * contact@healthywealthy.club (so replies are sent from that address). Setup steps are in
 * google/README.md. The website never calls this directly: the site's Cloudflare Worker checks
 * each entry and forwards it here with a shared secret.
 *
 *   Sheet 1 "Registrations": the launch registration page and the Join the 1% club popup.
 *   Sheet 2 "Enquiries":     the enquiry form on the home page.
 */

var FROM = "contact@healthywealthy.club";
var SENDER = "1% Daily Healthy Wealthy";
var SITE = "https://healthywealthy.club";
var BANNER = SITE + "/brand/email-banner.png";
var WHATSAPP = "https://wa.me/919513012911";
var PHONE = "+91 95130 12911";
var TZ = "Asia/Kolkata";
// The forms spreadsheet. Named here so the script works whether or not it was created from
// inside the sheet (a script made at script.google.com has no "active" spreadsheet).
var SHEET_ID = "1e2McHYHGNW7eG6aImwTZAcDfKZ7axaSVYPUbm0nwCCc";

var SHEETS = {
  registration: {
    name: "Registrations",
    index: 0,
    headers: ["Submitted (IST)", "Source", "Name", "Gender", "Mobile", "WhatsApp", "Email", "Date of birth", "Place", "Email sent"],
    row: function (d) {
      return [d.source, d.name, d.gender, d.phone, d.whatsapp, d.email, d.dob, d.place];
    },
  },
  enquiry: {
    name: "Enquiries",
    index: 1,
    headers: ["Submitted (IST)", "Name", "Mobile", "Email", "Interested in", "Message", "Email sent"],
    row: function (d) {
      return [d.name, d.phone, d.email, d.interests, d.message];
    },
  },
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = PropertiesService.getScriptProperties().getProperty("FORM_SECRET");
    if (!secret || body.secret !== secret) return reply({ ok: false, error: "unauthorised" });

    var conf = SHEETS[body.type];
    if (!conf) return reply({ ok: false, error: "unknown form" });
    var d = body.data || {};

    lock.waitLock(20000);
    var sheet = sheetFor(conf);
    var when = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm:ss");
    var values = [when].concat(conf.row(d)).map(safe);
    sheet.appendRow(values.concat(["pending"]));
    var rowNo = sheet.getLastRow();
    lock.releaseLock();

    var emailed = false;
    if (d.email) {
      try {
        sendReply(body.type, d);
        emailed = true;
      } catch (err) {
        console.error("Email failed: " + err);
      }
    }
    sheet.getRange(rowNo, conf.headers.length).setValue(emailed ? "yes" : d.email ? "failed" : "no email given");
    return reply({ ok: true, emailed: emailed });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (x) {}
  }
}

/* Finds the tab by name, creating it (with a bold, frozen header row) the first time. */
function sheetFor(conf) {
  var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(conf.name);
  if (!sheet) {
    var all = ss.getSheets();
    // Reuse an empty default tab ("Sheet1"/"Sheet2") in the right position, otherwise add one.
    var spare = all[conf.index];
    if (spare && spare.getLastRow() === 0 && !SHEETS_NAMES().includes(spare.getName())) {
      sheet = spare.setName(conf.name);
    } else {
      sheet = ss.insertSheet(conf.name, Math.min(conf.index, all.length));
    }
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(conf.headers);
    sheet.getRange(1, 1, 1, conf.headers.length).setFontWeight("bold").setBackground("#021b45").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    // Keep phone numbers and dates exactly as typed (no lost leading digits or date reformatting).
    sheet.getRange("A:Z").setNumberFormat("@");
  }
  return sheet;
}

function SHEETS_NAMES() {
  return [SHEETS.registration.name, SHEETS.enquiry.name];
}

/* Never let a value be read as a formula. */
function safe(v) {
  var s = v == null ? "" : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- Reply emails ---------------- */

function sendReply(type, d) {
  var first = String(d.name || "").split(" ")[0] || "there";
  var mail =
    type === "registration"
      ? {
          subject: "You are registered: welcome to 1% Daily Healthy Wealthy",
          heading: "Welcome to the club, " + esc(first) + ".",
          intro:
            "You are registered for 1% Daily Healthy Wealthy. Our free live session runs every morning at <b>5:30 am IST</b> on Google Meet, " +
            "and we will share the session link with you on WhatsApp.",
          rows: [
            ["Name", d.name],
            ["Mobile", d.phone],
            ["WhatsApp", d.whatsapp],
            ["Place", d.place],
          ],
          next: "Keep your mat ready, join a few minutes early, and start your first 1% with us.",
        }
      : {
          subject: "We have your enquiry: 1% Daily Healthy Wealthy",
          heading: "Thanks, " + esc(first) + ". We have your enquiry.",
          intro: "Someone from the club will call or message you within one working day with the session link and next steps.",
          rows: [
            ["Name", d.name],
            ["Mobile", d.phone],
            ["Interested in", d.interests],
          ],
          next: "If you have a question in the meantime, just reply to this email or message us on WhatsApp.",
        };

  var html = template(mail);
  var plain =
    mail.heading.replace(/<[^>]+>/g, "") + "\n\n" + mail.intro.replace(/<[^>]+>/g, "") + "\n\n" + mail.next + "\n\nWhatsApp: " + PHONE + "\n" + SITE;

  var opts = { htmlBody: html, name: SENDER, replyTo: FROM };
  // Sends from contact@healthywealthy.club when the script runs as that account, or when that
  // address is a "Send mail as" alias of the account running the script.
  if (Session.getEffectiveUser().getEmail() !== FROM && GmailApp.getAliases().indexOf(FROM) >= 0) opts.from = FROM;
  GmailApp.sendEmail(d.email, mail.subject, plain, opts);
}

function template(m) {
  var rows = m.rows
    .filter(function (r) {
      return r[1];
    })
    .map(function (r) {
      return (
        '<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:130px;">' +
        esc(r[0]) +
        '</td><td style="padding:8px 0;color:#021b45;font-size:14px;font-weight:600;">' +
        esc(r[1]) +
        "</td></tr>"
      );
    })
    .join("");

  return (
    '<!doctype html><html><body style="margin:0;padding:0;background:#f4f2ec;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ec;padding:24px 12px;"><tr><td align="center">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Segoe UI,Helvetica,Arial,sans-serif;">' +
    '<tr><td><a href="' + SITE + '"><img src="' + BANNER + '" width="600" alt="1% Daily Healthy Wealthy: 1% better, every day." style="display:block;width:100%;height:auto;border:0;"></a></td></tr>' +
    '<tr><td style="padding:32px 32px 8px;">' +
    '<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:30px;line-height:1.15;color:#021b45;">' + m.heading + "</h1>" +
    '<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#374151;">' + m.intro + "</p>" +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px dashed #d1d5db;border-bottom:1px dashed #d1d5db;margin:0 0 20px;">' + rows + "</table>" +
    '<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#374151;">' + esc(m.next) + "</p>" +
    '<a href="' + WHATSAPP + '" style="display:inline-block;padding:13px 22px;border-radius:999px;background:#047409;color:#ffffff;font-weight:600;font-size:15px;text-decoration:none;">Message us on WhatsApp</a>' +
    "</td></tr>" +
    '<tr><td style="padding:28px 32px 30px;font-size:12px;line-height:1.6;color:#6b7280;">' +
    "1% Daily Healthy Wealthy &middot; " + PHONE + ' &middot; <a href="mailto:' + FROM + '" style="color:#047409;">' + FROM + "</a><br>" +
    "Site no 19, 2nd Floor, Suvarna Hights, Suvarna Nagara, Doddabidarakallu, Bengaluru, Karnataka 560073<br>" +
    "Trading involves risk and losses can occur. Profit targets are goals, not guarantees." +
    "</td></tr></table></td></tr></table></body></html>"
  );
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

/* ---------------- Setup helpers (run once from the editor) ---------------- */

/** Creates the two tabs with headers. Run once after pasting the script. */
function setupSheets() {
  sheetFor(SHEETS.registration);
  sheetFor(SHEETS.enquiry);
}

/** Sends both reply emails to yourself, to check the design and the sender address. */
function sendTestEmails() {
  var me = Session.getEffectiveUser().getEmail();
  sendReply("registration", { name: "Test Member", phone: "9513012911", whatsapp: "9513012911", email: me, place: "Bengaluru" });
  sendReply("enquiry", { name: "Test Member", phone: "9513012911", email: me, interests: "Daily yoga sessions" });
}
