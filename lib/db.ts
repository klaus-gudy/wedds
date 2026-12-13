import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { seedEmptyWedding, seedSampleData } from "@/lib/seed";

const DB_PATH =
  process.env.WEDDS_DB ?? path.join(process.cwd(), "data", "wedds.db");

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS wedding (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  couple TEXT NOT NULL,
  wedding_date TEXT NOT NULL,
  venue TEXT NOT NULL DEFAULT '',
  target INTEGER NOT NULL DEFAULT 0 CHECK (target >= 0),
  payment_instructions TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS committee_members (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('admin', 'treasurer', 'member'))
);

CREATE TABLE IF NOT EXISTS contributors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  side TEXT NOT NULL CHECK (side IN ('bride', 'groom')),
  relation TEXT NOT NULL DEFAULT '',
  owner_id INTEGER REFERENCES committee_members(id) ON DELETE SET NULL,
  card_type TEXT CHECK (card_type IN ('single', 'double', 'vip')),
  card_issued INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pledges (
  id INTEGER PRIMARY KEY,
  contributor_id INTEGER NOT NULL REFERENCES contributors(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  contributor_id INTEGER NOT NULL REFERENCES contributors(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('mpesa', 'mixx', 'airtel', 'halopesa', 'cash', 'bank')),
  reference TEXT NOT NULL DEFAULT '',
  received_by INTEGER REFERENCES committee_members(id) ON DELETE SET NULL,
  paid_on TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS pledges_contributor ON pledges(contributor_id);
CREATE INDEX IF NOT EXISTS payments_contributor ON payments(contributor_id);
CREATE INDEX IF NOT EXISTS payments_paid_on ON payments(paid_on);
`;

declare global {
  var __weddsDb: DatabaseSync | undefined;
}

function open(): DatabaseSync {
  const isNew = DB_PATH === ":memory:" || !fs.existsSync(/*turbopackIgnore: true*/ DB_PATH);
  if (DB_PATH !== ":memory:") {
    fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(DB_PATH), { recursive: true });
  }
  const database = new DatabaseSync(/*turbopackIgnore: true*/ DB_PATH);
  database.exec(SCHEMA);
  if (isNew && process.env.WEDDS_SAMPLE_DATA !== "0") {
    seedSampleData(database);
  }
  seedEmptyWedding(database);
  return database;
}

/** The shared SQLite connection, opened (and seeded on first run) lazily. */
export function db(): DatabaseSync {
  globalThis.__weddsDb ??= open();
  return globalThis.__weddsDb;
}
