const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

function formatItem(db, item) {
  const aliasRows = db.prepare('SELECT alias FROM item_aliases WHERE item_id = ?').all(item.item_id);
  return {
    ...item,
    unit_conversions: JSON.parse(item.unit_conversions || '{}'),
    active: item.active === 1,
    aliases: aliasRows.map(r => r.alias)
  };
}

// GET /api/items — active items; both roles
router.get('/', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const items = db.prepare(`SELECT * FROM items WHERE active = 1 ORDER BY canonical_name`).all();
  res.json(items.map(i => formatItem(db, i)));
});

// GET /api/items/all — all items incl. inactive; admin only
router.get('/all', authenticateToken, requireRole('admin'), (req, res) => {
  const db = req.app.locals.db;
  const items = db.prepare(`SELECT * FROM items ORDER BY canonical_name`).all();
  res.json(items.map(i => formatItem(db, i)));
});

// POST /api/items — admin only
router.post('/', authenticateToken, requireRole('admin'), (req, res) => {
  const db = req.app.locals.db;
  const { canonical_name, base_unit, unit_rate, unit_conversions = {}, aliases = [] } = req.body;

  if (!canonical_name || !base_unit || unit_rate === undefined)
    return res.status(400).json({ error: 'canonical_name, base_unit, and unit_rate are required' });

  const create = db.transaction(() => {
    const { lastInsertRowid: itemId } = db.prepare(
      `INSERT INTO items (canonical_name, base_unit, unit_rate, unit_conversions, active) VALUES (?, ?, ?, ?, 1)`
    ).run(canonical_name.trim(), base_unit.trim(), Number(unit_rate), JSON.stringify(unit_conversions));

    for (const a of aliases) {
      const clean = a.toLowerCase().trim();
      if (clean) db.prepare('INSERT INTO item_aliases (item_id, alias) VALUES (?, ?)').run(itemId, clean);
    }
    return itemId;
  });

  const itemId = create();
  const item   = db.prepare('SELECT * FROM items WHERE item_id = ?').get(itemId);
  res.status(201).json(formatItem(db, item));
});

// PUT /api/items/:id — admin only
router.put('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM items WHERE item_id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });

  const {
    canonical_name = existing.canonical_name,
    base_unit      = existing.base_unit,
    unit_rate      = existing.unit_rate,
    unit_conversions,
    aliases,
    active
  } = req.body;

  const update = db.transaction(() => {
    db.prepare(`UPDATE items SET canonical_name=?, base_unit=?, unit_rate=?, unit_conversions=?, active=?, updated_at=datetime('now') WHERE item_id=?`)
      .run(
        canonical_name, base_unit, Number(unit_rate),
        JSON.stringify(unit_conversions ?? JSON.parse(existing.unit_conversions)),
        active !== undefined ? (active ? 1 : 0) : existing.active,
        id
      );

    if (aliases !== undefined) {
      db.prepare('DELETE FROM item_aliases WHERE item_id = ?').run(id);
      for (const a of aliases) {
        const clean = a.toLowerCase().trim();
        if (clean) db.prepare('INSERT INTO item_aliases (item_id, alias) VALUES (?, ?)').run(id, clean);
      }
    }
  });

  update();
  const item = db.prepare('SELECT * FROM items WHERE item_id = ?').get(id);
  res.json(formatItem(db, item));
});

// DELETE /api/items/:id — soft delete; admin only
router.delete('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM items WHERE item_id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });

  db.prepare(`UPDATE items SET active=0, updated_at=datetime('now') WHERE item_id=?`).run(id);
  res.json({ success: true, message: 'Item deactivated' });
});

// POST /api/items/bulk-import — upsert many items; admin only
router.post('/bulk-import', authenticateToken, requireRole('admin'), (req, res) => {
  const db = req.app.locals.db;
  const { items: rows } = req.body;

  if (!Array.isArray(rows) || rows.length === 0)
    return res.status(400).json({ error: 'Body must contain a non-empty "items" array' });

  const results = { imported: 0, updated: 0, errors: [] };

  const runBatch = db.transaction((rows) => {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowLabel = `Row ${i + 1} ("${row.canonical_name || ''}")`;

      // ── Validate required fields ──────────────────────────────────────────
      if (!row.canonical_name || typeof row.canonical_name !== 'string' || !row.canonical_name.trim()) {
        results.errors.push({ row: i + 1, error: 'canonical_name is required' }); continue;
      }
      if (!row.base_unit || typeof row.base_unit !== 'string') {
        results.errors.push({ row: i + 1, name: row.canonical_name, error: 'base_unit is required' }); continue;
      }
      if (row.unit_rate === undefined || row.unit_rate === null || isNaN(Number(row.unit_rate))) {
        results.errors.push({ row: i + 1, name: row.canonical_name, error: 'unit_rate must be a number' }); continue;
      }

      const canonical_name   = row.canonical_name.trim();
      const base_unit        = row.base_unit.trim();
      const unit_rate        = Number(row.unit_rate);
      const unit_conversions = JSON.stringify(
        row.unit_conversions && typeof row.unit_conversions === 'object' ? row.unit_conversions : {}
      );
      const aliases = Array.isArray(row.aliases)
        ? row.aliases.map(a => String(a).toLowerCase().trim()).filter(Boolean)
        : [];

      // ── Upsert by canonical_name (case-insensitive) ───────────────────────
      const existing = db.prepare(
        `SELECT item_id FROM items WHERE canonical_name = ? COLLATE NOCASE`
      ).get(canonical_name);

      if (existing) {
        db.prepare(
          `UPDATE items SET canonical_name=?, base_unit=?, unit_rate=?, unit_conversions=?, active=1, updated_at=datetime('now') WHERE item_id=?`
        ).run(canonical_name, base_unit, unit_rate, unit_conversions, existing.item_id);

        // Replace aliases
        db.prepare('DELETE FROM item_aliases WHERE item_id = ?').run(existing.item_id);
        for (const a of aliases)
          db.prepare('INSERT INTO item_aliases (item_id, alias) VALUES (?, ?)').run(existing.item_id, a);

        results.updated++;
      } else {
        const { lastInsertRowid: newId } = db.prepare(
          `INSERT INTO items (canonical_name, base_unit, unit_rate, unit_conversions, active) VALUES (?, ?, ?, ?, 1)`
        ).run(canonical_name, base_unit, unit_rate, unit_conversions);

        for (const a of aliases)
          db.prepare('INSERT INTO item_aliases (item_id, alias) VALUES (?, ?)').run(newId, a);

        results.imported++;
      }
    }
  });

  try {
    runBatch(rows);
    res.json({
      success: true,
      imported: results.imported,
      updated:  results.updated,
      errors:   results.errors,
      total_processed: results.imported + results.updated,
    });
  } catch (err) {
    console.error('Bulk import error:', err);
    res.status(500).json({ error: 'Bulk import failed: ' + err.message });
  }
});

module.exports = router;

