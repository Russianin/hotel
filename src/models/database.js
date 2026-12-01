/* День 15: подключение к SQLite (без ORM, встроенный модуль node:sqlite) */

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('../../server/config');

let db;

function createConnection() {
  const dir = path.dirname(DB_PATH);
  fs.mkdirSync(dir, { recursive: true });
  const connection = new DatabaseSync(DB_PATH);
  connection.exec('PRAGMA journal_mode = WAL;');
  connection.exec('PRAGMA foreign_keys = ON;');
  connection.exec('PRAGMA busy_timeout = 5000;');
  return connection;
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
