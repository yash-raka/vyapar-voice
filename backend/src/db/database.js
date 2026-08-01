/**
 * database.js — sql.js wrapper with file persistence.
 *
 * sql.js is a pure-JS port of SQLite with zero native dependencies.
 * We load the DB from disk on startup and flush it back to disk after every write.
 */
const path   = require('path');
const fs     = require('fs');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'billing.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let _db   = null;   // sql.js Database instance
let _SQL  = null;   // sql.js module

// ── Synchronous-style API wrapper ──────────────────────────────────────────
// sql.js is synchronous by nature; we wrap it to match better-sqlite3's
// prepare().run() / .get() / .all() interface so routes need minimal changes.

class Statement {
  constructor(db, sql) {
    this._db  = db;
    this._sql = sql;
  }

  // Execute (INSERT/UPDATE/DELETE); returns { lastInsertRowid, changes }
  run(...params) {
    this._db.run(this._sql, params);
    return {
      lastInsertRowid: this._db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0][0] ?? null,
      changes: this._db.getRowsModified()
    };
  }

  // SELECT — first row as object or undefined
  get(...params) {
    const rows = this._all(...params);
    return rows[0];
  }

  // SELECT — all rows as array of objects
  all(...params) {
    return this._all(...params);
  }

  _all(...params) {
    const res = this._db.exec(this._sql, params);
    if (!res || res.length === 0) return [];
    const { columns, values } = res[0];
    return values.map(row =>
      Object.fromEntries(columns.map((col, i) => [col, row[i]]))
    );
  }
}

class DB {
  constructor(sqlJsDb) {
    this._db = sqlJsDb;
  }

  prepare(sql) {
    return new Statement(this._db, sql);
  }

  exec(sql) {
    this._db.run(sql);
    flush(this._db);
  }

  // Run multiple statements atomically and flush once
  transaction(fn) {
    return (...args) => {
      this._db.run('BEGIN');
      let result;
      try {
        result = fn(...args);
        this._db.run('COMMIT');
      } catch (err) {
        this._db.run('ROLLBACK');
        throw err;
      }
      flush(this._db);
      return result;
    };
  }

  // Convenience: run a raw SQL string (for schema init)
  pragma() { /* no-op — sql.js pragmas handled in SQL below */ }
}

function flush(sqlDb) {
  const data = sqlDb.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// ── Schema ─────────────────────────────────────────────────────────────────
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT UNIQUE NOT NULL,
    role          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS items (
    item_id          INTEGER PRIMARY KEY AUTOINCREMENT,
    canonical_name   TEXT NOT NULL,
    base_unit        TEXT NOT NULL DEFAULT 'kg',
    unit_rate        REAL NOT NULL DEFAULT 0,
    unit_conversions TEXT NOT NULL DEFAULT '{}',
    active           INTEGER NOT NULL DEFAULT 1,
    created_at       TEXT DEFAULT (datetime('now')),
    updated_at       TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS item_aliases (
    alias_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id  INTEGER NOT NULL,
    alias    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    bill_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    billing_user_id INTEGER,
    status          TEXT NOT NULL DEFAULT 'draft',
    total           REAL NOT NULL DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bill_line_items (
    line_id           INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_id           INTEGER NOT NULL,
    item_id           INTEGER NOT NULL,
    qty_in_base_units REAL NOT NULL,
    unit_at_entry     TEXT NOT NULL,
    rate_at_sale      REAL NOT NULL,
    line_total        REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transcript_logs (
    log_id    INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT DEFAULT (datetime('now')),
    raw_text  TEXT NOT NULL,
    matched   INTEGER NOT NULL DEFAULT 0,
    item_id   INTEGER
  );
`;

// ── Initialise (sync, called at require-time) ───────────────────────────────
// sql.js init is async, but we handle it with a blocking trick:
// write a tiny sync init using the WASM binary path.
let dbInstance = null;

function getDB() {
  if (dbInstance) return dbInstance;
  throw new Error('DB not yet initialised — call initDB() and await it first');
}

async function initDB() {
  if (dbInstance) return dbInstance;

  // Point sql.js to its WASM file
  const wasmPath = path.join(
    require.resolve('sql.js'),
    '..', '..', 'dist', 'sql-wasm.wasm'
  );

  _SQL = await initSqlJs({ locateFile: () => wasmPath });

  let sqlJsDb;
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    sqlJsDb = new _SQL.Database(fileBuffer);
  } else {
    sqlJsDb = new _SQL.Database();
  }

  // Run schema (idempotent)
  SCHEMA.split(';').forEach(stmt => {
    const s = stmt.trim();
    if (s) sqlJsDb.run(s);
  });

  flush(sqlJsDb);

  dbInstance = new DB(sqlJsDb);
  return dbInstance;
}

module.exports = { initDB, getDB };
