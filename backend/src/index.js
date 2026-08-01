require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { initDB } = require('./db/database');

async function startServer() {
  // ── Init DB first (async, WASM load) ────────────────────────────────────
  console.log('Initialising database...');
  const db = await initDB();
  console.log('Database ready.');

  // Auto-seed on first run
  const { runSeed } = require('./db/seed');
  const count = await db.prepare('SELECT COUNT(*) AS c FROM users').get();
  if (!count || count.c == 0) {
    console.log('First run — seeding database with sample data...');
    await runSeed(db);
  }

  // ── Express app ──────────────────────────────────────────────────────────
  const app  = express();
  const PORT = process.env.PORT || 3001;

  app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'https://ai-powered-voice-billing-system.vercel.app'],
    credentials: true
  }));
  app.use(express.json({ limit: '1mb' }));

  // Pass db to routes via app.locals
  app.locals.db = db;

  const authRoutes  = require('./routes/auth');
  const itemRoutes  = require('./routes/items');
  const billRoutes  = require('./routes/bills');
  const printRoutes = require('./routes/print');
  const logRoutes   = require('./routes/logs');

  app.use('/api/auth',  authRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/bills', billRoutes);
  app.use('/api/print', printRoutes);
  app.use('/api/logs',  logRoutes);

  app.get('/api/health', (_req, res) =>
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  );

  app.use((err, _req, res, _next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(PORT, () => {
    console.log(`\n✅  VoiceBill backend running at http://localhost:${PORT}`);
    console.log(`    Credentials → admin: admin/admin123  |  billing: billing/bill123\n`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
