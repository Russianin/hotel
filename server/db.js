const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('./config');
let db;
function createConnection() {
  const dir = path.dirname(DB_PATH);
  fs.mkdirSync(dir, { recursive: true });
  const connection = new DatabaseSync(DB_PATH);
  connection.exec('PRAGMA journal_mode = WAL;');
  connection.exec('PRAGMA foreign_keys = ON;');
  connection.exec('PRAGMA busy_timeout = 5000;');
  migrate(connection);
  return connection;
}
function migrate(connection) {
  connection.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      slug          TEXT NOT NULL UNIQUE,
      name          TEXT NOT NULL,
      title         TEXT NOT NULL,
      category      TEXT NOT NULL,
      tagline       TEXT NOT NULL,
      description   TEXT NOT NULL,
      price         INTEGER NOT NULL CHECK (price > 0),
      area          INTEGER NOT NULL CHECK (area > 0),
      capacity      INTEGER NOT NULL CHECK (capacity > 0),
      beds          TEXT NOT NULL,
      floor         TEXT NOT NULL,
      image         TEXT NOT NULL,
      badge         TEXT,
      features      TEXT NOT NULL DEFAULT '[]',
      gallery       TEXT NOT NULL DEFAULT '[]',
      sort_order    INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      reference     TEXT NOT NULL UNIQUE,
      room_id       INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
      check_in      TEXT NOT NULL,
      check_out     TEXT NOT NULL,
      guests        INTEGER NOT NULL CHECK (guests > 0),
      nights        INTEGER NOT NULL CHECK (nights > 0),
      total_price   INTEGER NOT NULL CHECK (total_price > 0),
      guest_name    TEXT NOT NULL,
      email         TEXT NOT NULL,
      phone         TEXT NOT NULL,
      comment       TEXT,
      status        TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      CHECK (check_out > check_in)
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_room_dates
      ON bookings (room_id, check_in, check_out, status);
    CREATE TABLE IF NOT EXISTS requests (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT,
      phone         TEXT,
      topic         TEXT NOT NULL DEFAULT 'other',
      message       TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      author        TEXT NOT NULL,
      city          TEXT,
      rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      text          TEXT NOT NULL,
      room          TEXT,
      approved      INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS subscribers (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL UNIQUE,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
}
function getDb() {
  if (!db) db = createConnection();
  return db;
}
function closeDb() {
  if (db) {
    try {
      db.close();
    } catch {
    }
    db = null;
  }
}
module.exports = { getDb, closeDb };
