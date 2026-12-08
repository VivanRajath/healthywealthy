-- D1 database for class bookings (binding DB). Apply with:
--   npx wrangler d1 execute healthywealthy --remote --file worker/schema.sql
-- Safe to run again: every statement only creates what is missing.

CREATE TABLE IF NOT EXISTS bookings (
  token      TEXT PRIMARY KEY,          -- also the /join/<token> and /unsubscribe/<token> id
  created_at TEXT NOT NULL,             -- "YYYY-MM-DD HH:MM:SS" IST
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT NOT NULL,
  place      TEXT NOT NULL,
  slug       TEXT NOT NULL,
  class_name TEXT NOT NULL,
  session    TEXT NOT NULL,             -- "YYYY-MM-DD HH:MM" IST
  start_ms   INTEGER NOT NULL,
  end_ms     INTEGER NOT NULL,
  status     TEXT NOT NULL,             -- Booked, Link sent, Reminded, Joined, Cancelled
  daily      INTEGER NOT NULL DEFAULT 0,
  joined_at  TEXT,
  UNIQUE (email, slug, session)
);
CREATE INDEX IF NOT EXISTS bookings_due ON bookings (status, start_ms);
CREATE INDEX IF NOT EXISTS bookings_email ON bookings (email, created_at);

CREATE TABLE IF NOT EXISTS subscribers (
  token      TEXT PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  name       TEXT,
  phone      TEXT,
  place      TEXT,
  created_at TEXT NOT NULL,
  status     TEXT NOT NULL              -- Active, Unsubscribed
);

CREATE TABLE IF NOT EXISTS email_log (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       TEXT NOT NULL,
  to_email TEXT NOT NULL,
  type     TEXT NOT NULL,               -- link, confirm, reminder, cancelled, nightly
  ref      TEXT,
  result   TEXT NOT NULL,               -- sent, test, failed
  detail   TEXT
);
CREATE INDEX IF NOT EXISTS email_log_at ON email_log (at);

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);

-- "Email me the link before every <class>": one row per person per class.
CREATE TABLE IF NOT EXISTS class_subs (
  token      TEXT PRIMARY KEY,          -- /join/c/<token>/... and /unsubscribe/<token>
  email      TEXT NOT NULL,
  name       TEXT,
  phone      TEXT,
  place      TEXT,
  slug       TEXT NOT NULL,
  class_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status     TEXT NOT NULL,             -- Active, Unsubscribed
  UNIQUE (email, slug)
);
CREATE INDEX IF NOT EXISTS class_subs_slug ON class_subs (slug, status);

-- Which session reminders went to which class subscriber (so each is sent once).
CREATE TABLE IF NOT EXISTS class_sub_sent (
  token   TEXT NOT NULL,
  session TEXT NOT NULL,
  PRIMARY KEY (token, session)
);

-- Who opened a join link for which session: the leaderboard's source.
CREATE TABLE IF NOT EXISTS attendance (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  at         TEXT NOT NULL,
  email      TEXT NOT NULL,
  name       TEXT,
  phone      TEXT,
  slug       TEXT NOT NULL,
  class_name TEXT NOT NULL,
  session    TEXT NOT NULL,
  via        TEXT NOT NULL,             -- booking, every-class reminder, nightly schedule
  UNIQUE (email, slug, session)
);
CREATE INDEX IF NOT EXISTS attendance_email ON attendance (email);
