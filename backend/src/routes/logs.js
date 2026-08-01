const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

router.get('/', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const { matched, limit = 500 } = req.query;

  let sql    = `SELECT l.*, i.canonical_name AS item_name FROM transcript_logs l LEFT JOIN items i ON l.item_id = i.item_id`;
  const params = [];

  if (matched !== undefined) {
    params.push(matched === 'true' ? 1 : 0);
    sql += ` WHERE l.matched = $${params.length}`;
  }
  
  params.push(Math.min(parseInt(limit)||500, 2000));
  sql += ` ORDER BY l.timestamp DESC LIMIT $${params.length}`;

  const rows = await db.prepare(sql).all(params);
  res.json(rows.map(r => ({ ...r, matched: r.matched === 1 })));
});

router.post('/', authenticateToken, requireRole('billing'), async (req, res) => {
  const db = req.app.locals.db;
  const { raw_text, matched = false, item_id = null } = req.body;
  if (!raw_text) return res.status(400).json({ error: 'raw_text required' });

  try {
    const { lastInsertRowid } = await db.prepare(
      `INSERT INTO transcript_logs (raw_text, matched, item_id) VALUES ($1, $2, $3) RETURNING log_id`
    ).run(raw_text.trim(), matched ? 1 : 0, item_id);

    res.status(201).json({ log_id: lastInsertRowid, success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create log' });
  }
});

module.exports = router;
