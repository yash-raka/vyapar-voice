const { Pool } = require('pg');

let pool = null;
let dbInstance = null;

class DBWrapper {
  constructor(client) {
    this.client = client;
  }

  async get(sql, ...params) {
    // If params is an array of arrays, flatten it (some legacy calls used .get(param) or .get(...params))
    const p = Array.isArray(params[0]) ? params[0] : params;
    const res = await this.client.query(sql, p);
    return res.rows[0];
  }

  async all(sql, ...params) {
    const p = Array.isArray(params[0]) ? params[0] : params;
    const res = await this.client.query(sql, p);
    return res.rows;
  }

  async run(sql, ...params) {
    const p = Array.isArray(params[0]) ? params[0] : params;
    const res = await this.client.query(sql, p);
    return {
      // In PG, to get last inserted ID, use RETURNING id in the query,
      // and we return it as lastInsertRowid for compatibility if present.
      lastInsertRowid: res.rows.length > 0 ? Object.values(res.rows[0])[0] : null,
      changes: res.rowCount
    };
  }

  async transaction(fn) {
    // If this wrapper is already wrapping a single client (inside a transaction),
    // don't open another one (PG doesn't support nested transactions natively without savepoints).
    if (this.client !== pool) {
      return await fn(this);
    }

    const client = await pool.connect();
    const txWrapper = new DBWrapper(client);
    try {
      await client.query('BEGIN');
      const result = await fn(txWrapper);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // To support old db.prepare(...).get() style
  prepare(sql) {
    return {
      get: async (...params) => this.get(sql, ...params),
      all: async (...params) => this.all(sql, ...params),
      run: async (...params) => this.run(sql, ...params),
    };
  }
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    user_id       SERIAL PRIMARY KEY,
    username      VARCHAR(255) UNIQUE NOT NULL,
    role          VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS items (
    item_id          SERIAL PRIMARY KEY,
    canonical_name   VARCHAR(255) NOT NULL,
    base_unit        VARCHAR(50) NOT NULL DEFAULT 'kg',
    unit_rate        NUMERIC NOT NULL DEFAULT 0,
    unit_conversions TEXT NOT NULL DEFAULT '{}',
    active           INTEGER NOT NULL DEFAULT 1,
    created_at       TIMESTAMP DEFAULT NOW(),
    updated_at       TIMESTAMP DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS item_aliases (
    alias_id SERIAL PRIMARY KEY,
    item_id  INTEGER NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
    alias    VARCHAR(255) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    bill_id         SERIAL PRIMARY KEY,
    billing_user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    status          VARCHAR(50) NOT NULL DEFAULT 'draft',
    total           NUMERIC NOT NULL DEFAULT 0,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS bill_line_items (
    line_id           SERIAL PRIMARY KEY,
    bill_id           INTEGER NOT NULL REFERENCES bills(bill_id) ON DELETE CASCADE,
    item_id           INTEGER NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
    qty_in_base_units NUMERIC NOT NULL,
    unit_at_entry     VARCHAR(50) NOT NULL,
    rate_at_sale      NUMERIC NOT NULL,
    line_total        NUMERIC NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transcript_logs (
    log_id    SERIAL PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT NOW(),
    raw_text  TEXT NOT NULL,
    matched   INTEGER NOT NULL DEFAULT 0,
    item_id   INTEGER
  );
`;

function getDB() {
  if (dbInstance) return dbInstance;
  throw new Error('DB not yet initialised — call initDB() and await it first');
}

async function initDB() {
  if (dbInstance) return dbInstance;

  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for Supabase
  });

  // Run schema
  await pool.query(SCHEMA);

  dbInstance = new DBWrapper(pool);
  return dbInstance;
}

module.exports = { initDB, getDB };
