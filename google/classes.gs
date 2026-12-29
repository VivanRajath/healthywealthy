/**
 * 1% Daily Healthy Wealthy: class timetable and bookings in the Google Sheet.
 *
 * Add this as a second file in the same Apps Script project as forms.gs
 * (Files > + > Script, name it "classes"). Optional: set the CLASSES_SHEET_ID script property to
 * keep the class tabs in their own spreadsheet (see classBook below). Then run setupClasses once.
 *
 * Tabs the admin edits:
 *   Classes        one row per class: ID, name, Active/Paused, Meet link, teacher, length
 *   Schedule       one row per time: class ID, days ("Mon to Sat", "Tue, Thu, Sat", "Daily"), time ("05:30")
 *   Cancellations  one row per cancelled day: date, class ID (or All), reason
 * Tabs the website fills in (view only):
 *   Class bookings, Nightly schedule, Class reminders (before every <class>),
 *   Attendance (who opened a join link: the leaderboard's source) plus one
 *   "<Class> attendance" tab per class, kept in step with the Classes tab (syncClassTabs), Leaderboard (month) and
 *   Leaderboard (all time), rewritten every night at 9 pm, Email log
 *
 * The website reads the timetable from here every 2 minutes, so edits show up on the site and
 * in the emails within about 2 minutes. Pausing a class hides it on the site, closes booking,
 * and tells anyone already booked; its old rows stay in the sheet, greyed out.
 */

var CLASS_TABS = {
  classes: { name: "Classes", headers: ["Class ID", "Name", "Status", "Meet link", "Teacher", "Duration (min)", "Notes", "Summary (shown on the website)", "Image link"] },
  schedule: { name: "Schedule", headers: ["Class ID", "Days", "Time (IST, 24h)", "Notes"] },
  cancel: { name: "Cancellations", headers: ["Date (YYYY-MM-DD)", "Class ID or All", "Reason (shown in the email)"] },
  quotes: { name: "Quotes", headers: ["Quote (one per day, in order)", "By (optional)"] },
  bookings: {
    name: "Class bookings",
    headers: ["Booking ID", "Booked at (IST)", "Name", "Phone", "Email", "Place", "Class", "Session", "Status", "Nightly schedule"],
  },
  subs: { name: "Nightly schedule", headers: ["ID", "Since (IST)", "Name", "Email", "Phone", "Place", "Status"] },
  csubs: { name: "Class reminders", headers: ["ID", "Since (IST)", "Name", "Email", "Phone", "Place", "Class", "Status"] },
  attendance: { name: "Attendance", headers: ["Date", "Time", "Class", "Teacher", "Name", "Email", "Phone", "Joined at (IST)", "Came from"] },
  boardMonth: { name: "Leaderboard (month)", headers: ["Rank", "Name", "Email", "Phone", "City", "Days this month", "Days all time", "Current streak", "Best streak", "Consistency (month)", "Classes joined", "Favourite class", "Manual (keep as typed)"] },
  boardAll: { name: "Leaderboard (all time)", headers: ["Rank", "Name", "Email", "Phone", "City", "Days this month", "Days all time", "Current streak", "Best streak", "Consistency (month)", "Classes joined", "Favourite class", "Manual (keep as typed)"] },
  log: { name: "Email log", headers: ["Time (IST)", "To", "Type", "Booking or subscriber ID", "Result", "Detail"] },
};

/*
  Which spreadsheet holds the class tabs. To keep classes apart from the forms, make a new
  Google Sheet, then in this Apps Script project add a Script property CLASSES_SHEET_ID with
  that sheet's ID (the long part of its address between /d/ and /edit). Without it, the class
  tabs go into the same spreadsheet as the forms.
*/
function classBook() {
  var id = PropertiesService.getScriptProperties().getProperty("CLASSES_SHEET_ID");
  return id ? SpreadsheetApp.openById(id.trim()) : book();
}

var CLASS_TYPES = { timetable: 1, booking: 1, subscriber: 1, classsub: 1, attendance: 1, leaderboard: 1, status: 1, emaillog: 1 };

/*
  The club morning (India time). Google Meet ends free calls at 60 minutes, so there are two calls:
  Meet link 1, 5:30 to 6:00: Yoga and Meditation, every day.
  Break, 6:00 to 6:10.
  Meet link 2, 6:10: the day's session (15 minutes), one of Gratitude, Ho'oponopono, Visualization or
  Water therapy, then stock market trading awareness (6:25 to 6:55) on the same call. Paste the same
  link 2 in all four rows of Classes. Days for the four are left for the admin to fill in.
  5:00: the morning email (a quote from the Quotes tab and the day's Join links) to daily subscribers.
*/
var DEFAULT_CLASSES = [
  ["yoga-meditation", "Yoga and Meditation", "Active", "", "", 30, "Meet link 1, every day"],
  ["gratitude", "Gratitude", "Active", "", "", 15, "Meet link 2"],
  ["hooponopono", "Ho'oponopono", "Active", "", "", 15, "Meet link 2"],
  ["visualization", "Visualization", "Active", "", "", 15, "Meet link 2"],
  ["water-therapy", "Water therapy", "Active", "", "", 15, "Meet link 2"],
];
var DEFAULT_SCHEDULE = [
  ["yoga-meditation", "Daily", "05:30", "Meet link 1"],
  ["gratitude", "", "06:10", "Fill in the days"],
  ["hooponopono", "", "06:10", "Fill in the days"],
  ["visualization", "", "06:10", "Fill in the days"],
  ["water-therapy", "", "06:10", "Fill in the days"],
];
var DEFAULT_QUOTES = [
  ["One percent better than yesterday is enough. Do it again tomorrow.", ""],
  ["You do not need a perfect morning. You only need to show up for this one.", ""],
  ["Small steps, taken every day, go further than big plans that wait.", ""],
  ["Calm is a skill. Every morning you practise it, it gets easier.", ""],
  ["Start with gratitude and the day has already gone a little right.", ""],
  ["Consistency beats intensity. Come back, even on the slow days.", ""],
  ["Your future self is built from ordinary mornings like this one.", ""],
];

/* Class IDs that have a page on the website (lib/classes.ts). A new class needs a page from the developer. */
var WEBSITE_PAGES = ["yoga-meditation", "gratitude", "hooponopono", "visualization", "water-therapy"];

/* The "<Class> attendance" tab for one class name, like "Yoga attendance". */
function classAttendanceTab_(name) {
  return { name: String(name).replace(/[\[\]*?\/\:]/g, " ").trim() + " attendance", headers: CLASS_TABS.attendance.headers };
}

/**
 * Keeps one "<Class> attendance" tab per class in the Classes tab: makes the missing ones (with
 * headings) and deletes empty ones (headings only) for classes no longer listed. A tab that has any
 * attendance in it is never deleted. Runs from setupClasses, when the Classes tab is edited, and
 * from the Healthy Wealthy menu.
 */
function syncClassTabs() {
  var ss = classBook();
  var t = readTimetable_();
  var want = t.classes.map(function (c) { return classAttendanceTab_(c.name).name; });
  t.classes.forEach(function (c) { classSheet_(classAttendanceTab_(c.name)); });
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName();
    if (!/ attendance$/.test(n) || n === CLASS_TABS.attendance.name || want.indexOf(n) >= 0) return;
    if (sh.getLastRow() <= 1 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });
}

/* Called from doPost in forms.gs for the class types. */
function handleClass(type, d) {
  if (type === "timetable") return readTimetable_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (type === "booking") {
      appendClassRow_(CLASS_TABS.bookings, [d.id, d.at, d.name, d.phone, d.email, d.place, d.cls, d.session, d.status, d.daily]);
    } else if (type === "subscriber") {
      upsertSubscriber_(d);
    } else if (type === "status") {
      setStatuses_(d || []);
    } else if (type === "classsub") {
      upsertClassSub_(d);
    } else if (type === "attendance") {
      // Everyone in "Attendance", and each class in its own tab, like "Yoga attendance".
      var att = [d.date, d.time, d.cls, d.teacher, d.name, d.email, d.phone, d.at, d.via];
      appendClassRow_(CLASS_TABS.attendance, att);
      appendClassRow_(classAttendanceTab_(d.cls), att);
    } else if (type === "leaderboard") {
      writeBoard_(CLASS_TABS.boardMonth, d.month || [], d.updated);
      writeBoard_(CLASS_TABS.boardAll, d.all || [], d.updated);
    } else if (type === "emaillog") {
      // One email, or the list from one reminder run.
      [].concat(d).forEach(function (l) {
        appendClassRow_(CLASS_TABS.log, [l.at, l.to, l.type, l.ref, l.result, l.detail]);
      });
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Reading the timetable ---------------- */

function readTimetable_() {
  var ss = classBook();
  var tz = ss.getSpreadsheetTimeZone();
  var rows = function (conf) {
    var sh = ss.getSheetByName(conf.name);
    if (!sh || sh.getLastRow() < 2) return [];
    return sh.getRange(2, 1, sh.getLastRow() - 1, conf.headers.length).getValues();
  };
  var text = function (v, fmt) {
    if (v instanceof Date) return Utilities.formatDate(v, tz, fmt);
    return String(v == null ? "" : v).trim();
  };
  var classes = rows(CLASS_TABS.classes)
    .filter(function (r) { return r[0] || r[1]; })
    .map(function (r) {
      return { id: text(r[0]), name: text(r[1]), status: text(r[2]) || "Active", meet: text(r[3]), teacher: text(r[4]), duration: Number(r[5]) || 60, summary: text(r[7]), image: text(r[8]) };
    });
  var slots = rows(CLASS_TABS.schedule)
    .filter(function (r) { return r[0] && r[2] !== ""; })
    .map(function (r) {
      return { id: text(r[0]), days: text(r[1]), time: text(r[2], "HH:mm") };
    });
  var cancellations = rows(CLASS_TABS.cancel)
    .filter(function (r) { return r[0]; })
    .map(function (r) {
      return { date: text(r[0], "yyyy-MM-dd"), id: text(r[1]) || "All", reason: text(r[2]) };
    });
  // The 5:00 am email takes one quote a day from here, in order, then starts again.
  var quotes = rows(CLASS_TABS.quotes)
    .filter(function (r) { return text(r[0]); })
    .map(function (r) { return { text: text(r[0]), by: text(r[1]) }; });
  return { ok: true, classes: classes, slots: slots, cancellations: cancellations, quotes: quotes };
}

/* ---------------- Writing ---------------- */

function classSheet_(conf) {
  var ss = classBook();
  var sh = ss.getSheetByName(conf.name);
  if (!sh) sh = ss.insertSheet(conf.name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(conf.headers);
    sh.getRange(1, 1, 1, conf.headers.length).setFontWeight("bold").setBackground("#021b45").setFontColor("#ffffff");
    sh.setFrozenRows(1);
    sh.getRange("A:Z").setNumberFormat("@");
  }
  return sh;
}

function appendClassRow_(conf, values) {
  classSheet_(conf).appendRow(values.map(safe));
}

function findRow_(sh, id) {
  if (!id || sh.getLastRow() < 2) return 0;
  var hit = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}

function setStatuses_(list) {
  var sh = classSheet_(CLASS_TABS.bookings);
  var col = CLASS_TABS.bookings.headers.indexOf("Status") + 1;
  list.forEach(function (c) {
    var row = findRow_(sh, c.id);
    if (row) sh.getRange(row, col).setValue(safe(c.status));
  });
}

function upsertSubscriber_(d) {
  var sh = classSheet_(CLASS_TABS.subs);
  var row = findRow_(sh, d.id);
  if (row) {
    sh.getRange(row, 7).setValue(safe(d.status));
    if (d.name) sh.getRange(row, 3, 1, 4).setValues([[d.name, d.email, d.phone, d.place].map(safe)]);
  } else {
    sh.appendRow([d.id, d.at, d.name, d.email, d.phone, d.place, d.status].map(safe));
  }
}

function upsertClassSub_(d) {
  var sh = classSheet_(CLASS_TABS.csubs);
  var row = findRow_(sh, d.id);
  if (row) {
    sh.getRange(row, 8).setValue(safe(d.status));
    if (d.name) sh.getRange(row, 3, 1, 4).setValues([[d.name, d.email, d.phone, d.place].map(safe)]);
  } else {
    sh.appendRow([d.id, d.at, d.name, d.email, d.phone, d.place, d.cls, d.status].map(safe));
  }
}

/* The leaderboard tabs are rewritten in full every night at 9 pm (by the website). */
function writeBoard_(conf, rows, updated) {
  var sh = classSheet_(conf);
  var width = conf.headers.length;
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, width).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, width).setValues(rows.map(function (r) { return r.map(safe); }));
  sh.getRange(1, width + 1, 1, 3).clearContent();
  sh.getRange(1, width + 2).setValue("Updated " + (updated || "") + " IST").setFontStyle("italic").setFontColor("#6b7280");
}

/* ---------------- Setup (run once from the editor) ---------------- */

/** Creates the class tabs, fills in the current timetable, and adds dropdowns and greying. */
function setupClasses() {
  var classes = classSheet_(CLASS_TABS.classes);
  // Older sheets were made with fewer columns: add any new headings (Summary, Image link) without moving data.
  installEditTrigger_();
  // Older sheets were made with fewer columns: write the current headings (data rows are not moved).
  ["classes", "boardMonth", "boardAll"].forEach(function (k) {
    var heads = CLASS_TABS[k].headers;
    classSheet_(CLASS_TABS[k]).getRange(1, 1, 1, heads.length).setValues([heads]).setFontWeight("bold").setBackground("#021b45").setFontColor("#ffffff");
  });
  // Leaderboard tabs: a tick box per row. Ticked rows are kept as typed at 9 pm.
  ["boardMonth", "boardAll"].forEach(function (k) {
    var sh = classSheet_(CLASS_TABS[k]);
    sh.getRange(2, CLASS_TABS[k].headers.length, 999, 1).setNumberFormat("General").setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  });
  if (classes.getLastRow() === 1) classes.getRange(2, 1, DEFAULT_CLASSES.length, 7).setValues(DEFAULT_CLASSES);
  var schedule = classSheet_(CLASS_TABS.schedule);
  if (schedule.getLastRow() === 1) schedule.getRange(2, 1, DEFAULT_SCHEDULE.length, 4).setValues(DEFAULT_SCHEDULE);
  var cancel = classSheet_(CLASS_TABS.cancel);
  var quotes = classSheet_(CLASS_TABS.quotes);
  if (quotes.getLastRow() === 1) quotes.getRange(2, 1, DEFAULT_QUOTES.length, 2).setValues(DEFAULT_QUOTES);
  ["bookings", "subs", "csubs", "attendance", "boardMonth", "boardAll", "log"].forEach(function (k) { classSheet_(CLASS_TABS[k]); });
  syncClassTabs();

  // Status: Active or Paused.
  classes.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["Active", "Paused"], true).setAllowInvalid(false).build());
  classes.getRange("F2:F").setNumberFormat("0");
  // Schedule and Cancellations: pick a class from the Classes tab.
  schedule.getRange("A2:A").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(classes.getRange("A2:A"), true).setAllowInvalid(false).build());
  refreshCancelDropdown();
  cancel.getRange("A2:A").setNumberFormat("yyyy-mm-dd");

  // Grey out paused classes and cancelled bookings (the data stays, it just reads as inactive).
  var grey = function (sh, range, formula) {
    var rules = sh.getConditionalFormatRules().filter(function (r) {
      return !r.getBooleanCondition() || r.getBooleanCondition().getCriteriaValues()[0] !== formula;
    });
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formula).setFontColor("#9aa0a6").setBackground("#f1f3f4").setRanges([sh.getRange(range)]).build());
    sh.setConditionalFormatRules(rules);
  };
  grey(classes, "A2:I", '=$C2="Paused"');
  grey(classSheet_(CLASS_TABS.bookings), "A2:J", '=LEFT($I2,9)="Cancelled"');
  grey(classSheet_(CLASS_TABS.subs), "A2:G", '=$G2="Unsubscribed"');
  grey(classSheet_(CLASS_TABS.csubs), "A2:H", '=$H2="Unsubscribed"');
  Logger.log("Class tabs are ready in: " + classBook().getUrl());
}

/** The Cancellations "Class ID or All" dropdown. Run again after adding a class. */
function refreshCancelDropdown() {
  var ids = classSheet_(CLASS_TABS.classes).getRange("A2:A").getValues().map(function (r) { return String(r[0]).trim(); }).filter(String);
  classSheet_(CLASS_TABS.cancel)
    .getRange("B2:B")
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["All"].concat(ids), true).setAllowInvalid(false).build());
}

/* A "Healthy Wealthy" menu in the sheet, for the admin. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Healthy Wealthy")
    .addItem("Check the timetable", "checkTimetable")
    .addItem("Update the class dropdowns", "refreshCancelDropdown")
    .addItem("Update the class attendance tabs", "syncClassTabs")
    .addToUi();
}

/** Shows what the website will read, and flags rows it cannot understand. */
function checkTimetable() {
  var t = readTimetable_();
  var problems = [];
  var ids = t.classes.map(function (c) { return c.id; });
  t.slots.forEach(function (s, i) {
    if (ids.indexOf(s.id) < 0) problems.push("Schedule row " + (i + 2) + ": class ID '" + s.id + "' is not in Classes.");
    if (!/^\d{1,2}[:.]\d{2}(\s*[ap]m)?$/i.test(s.time)) problems.push("Schedule row " + (i + 2) + ": time '" + s.time + "' should look like 05:30 or 17:15.");
    if (!s.days) problems.push("Schedule row " + (i + 2) + ": Days is empty, so " + s.id + " does not show on the website yet.");
  });
  t.classes.forEach(function (c, i) {
    if (c.status === "Active" && !/^https:\/\/meet\.google\.com\//.test(c.meet)) problems.push("Classes row " + (i + 2) + ": " + c.name + " has no Google Meet link yet.");
    if (c.status === "Active" && WEBSITE_PAGES.indexOf(c.id) < 0) problems.push("Classes row " + (i + 2) + ": " + c.name + " (" + c.id + ") has no page on the website yet. It can be booked, but ask the developer for its page.");
    if (c.status === "Active" && !t.slots.some(function (s) { return s.id === c.id; })) problems.push("Classes row " + (i + 2) + ": " + c.name + " is Active but has no time in Schedule.");
  });
  if (!t.quotes.length) problems.push("Quotes tab is empty: the 5:00 am email uses the website's built-in quotes until you add some.");
  var active = t.classes.filter(function (c) { return c.status === "Active"; }).length;
  var msg =
    active + " active classes, " + t.slots.length + " class times, " + t.cancellations.length + " cancellations.\n\n" +
    (problems.length ? "To fix:\n- " + problems.join("\n- ") : "Everything looks good.");
  // Run from the editor there is no sheet on screen, so the result goes to the Execution log.
  try {
    SpreadsheetApp.getUi().alert("Timetable check", msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(msg);
  }
}


/* ---------------- Instant updates to the website ---------------- */

var SITE_REFRESH_URL = "https://healthywealthy.club/api/timetable/refresh";
var SITE_BOARD_URL = "https://healthywealthy.club/api/leaderboard/refresh";

/*
  Runs whenever anyone edits the class spreadsheet (installed by setupClasses). An edit to the
  Classes, Schedule or Cancellations tab sends the whole timetable to the website straight away,
  and an edit to a leaderboard tab sends both leaderboards (pushBoard),
  so a new summary, teacher, time or Meet link shows within seconds. Edits to other tabs are ignored.
  The 5-minute and 9 pm jobs carry on as before.
*/
function onClassesEdit(e) {
  var name = e && e.range ? e.range.getSheet().getName() : "";
  var watched = [CLASS_TABS.classes.name, CLASS_TABS.schedule.name, CLASS_TABS.cancel.name, CLASS_TABS.quotes.name];
  if (name === CLASS_TABS.boardMonth.name || name === CLASS_TABS.boardAll.name) return pushBoard();
  if (name && watched.indexOf(name) < 0) return;
  pushTimetable();
  // A class added, renamed or removed in Classes gets (or loses, if empty) its attendance tab.
  if (name === CLASS_TABS.classes.name) {
    try {
      syncClassTabs();
      refreshCancelDropdown();
    } catch (err) {
      Logger.log("Class tabs: " + err);
    }
  }
}

/* Sends the timetable to the website now. Can also be run by hand from the editor. */
function pushTimetable() {
  var secret = PropertiesService.getScriptProperties().getProperty("FORM_SECRET");
  var res = UrlFetchApp.fetch(SITE_REFRESH_URL, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ secret: secret, timetable: readTimetable_() }),
    muteHttpExceptions: true,
  });
  Logger.log("Website update: " + res.getResponseCode() + " " + res.getContentText());
}

/* Sends both leaderboard tabs to the website as typed. Rows ticked "Manual" are kept at 9 pm. */
function pushBoard() {
  var read = function (conf) {
    var sh = classBook().getSheetByName(conf.name);
    if (!sh || sh.getLastRow() < 2) return [];
    return sh.getRange(2, 1, sh.getLastRow() - 1, conf.headers.length).getValues();
  };
  var secret = PropertiesService.getScriptProperties().getProperty("FORM_SECRET");
  var res = UrlFetchApp.fetch(SITE_BOARD_URL, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ secret: secret, month: read(CLASS_TABS.boardMonth), all: read(CLASS_TABS.boardAll) }),
    muteHttpExceptions: true,
  });
  Logger.log("Leaderboard update: " + res.getResponseCode() + " " + res.getContentText());
}

/* Adds the edit trigger on the class spreadsheet once (setupClasses calls this). */
function installEditTrigger_() {
  var id = classBook().getId();
  var exists = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === "onClassesEdit" && t.getTriggerSourceId() === id;
  });
  if (!exists) ScriptApp.newTrigger("onClassesEdit").forSpreadsheet(id).onEdit().create();
}

