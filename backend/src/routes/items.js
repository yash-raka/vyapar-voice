const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

async function formatItem(db, item) {
  const aliasRows = await db.prepare('SELECT alias FROM item_aliases WHERE item_id = $1').all(item.item_id);
  return {
    ...item,
    unit_conversions: JSON.parse(item.unit_conversions || '{}'),
    active: item.active === 1,
    aliases: aliasRows.map(r => r.alias)
  };
}

router.get('/', authenticateToken, async (req, res) => {
  const db = req.app.locals.db;
  const items = await db.prepare(`SELECT * FROM items WHERE active = 1 ORDER BY canonical_name`).all();
  const formattedItems = await Promise.all(items.map(i => formatItem(db, i)));
  res.json(formattedItems);
});

router.get('/all', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const items = await db.prepare(`SELECT * FROM items ORDER BY canonical_name`).all();
  const formattedItems = await Promise.all(items.map(i => formatItem(db, i)));
  res.json(formattedItems);
});

router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const { canonical_name, base_unit, unit_rate, unit_conversions = {}, aliases = [] } = req.body;

  if (!canonical_name || !base_unit || unit_rate === undefined)
    return res.status(400).json({ error: 'canonical_name, base_unit, and unit_rate are required' });

  try {
    const itemId = await db.transaction(async (tx) => {
      const { lastInsertRowid } = await tx.prepare(
        `INSERT INTO items (canonical_name, base_unit, unit_rate, unit_conversions, active) VALUES ($1, $2, $3, $4, 1) RETURNING item_id`
      ).run(canonical_name.trim(), base_unit.trim(), Number(unit_rate), JSON.stringify(unit_conversions));

      for (const a of aliases) {
        const clean = a.toLowerCase().trim();
        if (clean) await tx.prepare('INSERT INTO item_aliases (item_id, alias) VALUES ($1, $2)').run(lastInsertRowid, clean);
      }
      return lastInsertRowid;
    });

    const item = await db.prepare('SELECT * FROM items WHERE item_id = $1').get(itemId);
    res.status(201).json(await formatItem(db, item));
  } catch (error) {
    res.status(500).json({ error: 'Failed to create item' });
  }
});

router.put('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = await db.prepare('SELECT * FROM items WHERE item_id = $1').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });

  const {
    canonical_name = existing.canonical_name,
    base_unit      = existing.base_unit,
    unit_rate      = existing.unit_rate,
    unit_conversions,
    aliases,
    active
  } = req.body;

  try {
    await db.transaction(async (tx) => {
      await tx.prepare(`UPDATE items SET canonical_name=$1, base_unit=$2, unit_rate=$3, unit_conversions=$4, active=$5, updated_at=NOW() WHERE item_id=$6`)
        .run(
          canonical_name, base_unit, Number(unit_rate),
          JSON.stringify(unit_conversions ?? JSON.parse(existing.unit_conversions)),
          active !== undefined ? (active ? 1 : 0) : existing.active,
          id
        );

      if (aliases !== undefined) {
        await tx.prepare('DELETE FROM item_aliases WHERE item_id = $1').run(id);
        for (const a of aliases) {
          const clean = a.toLowerCase().trim();
          if (clean) await tx.prepare('INSERT INTO item_aliases (item_id, alias) VALUES ($1, $2)').run(id, clean);
        }
      }
    });

    const item = await db.prepare('SELECT * FROM items WHERE item_id = $1').get(id);
    res.json(await formatItem(db, item));
  } catch (error) {
    res.status(500).json({ error: 'Failed to update item' });
  }
});

router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = await db.prepare('SELECT * FROM items WHERE item_id = $1').get(id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });

  await db.prepare(`UPDATE items SET active=0, updated_at=NOW() WHERE item_id=$1`).run(id);
  res.json({ success: true, message: 'Item deactivated' });
});

router.post('/bulk-import', authenticateToken, requireRole('admin'), async (req, res) => {
  const db = req.app.locals.db;
  const { items: rows } = req.body;

  if (!Array.isArray(rows) || rows.length === 0)
    return res.status(400).json({ error: 'Body must contain a non-empty "items" array' });

  const results = { imported: 0, updated: 0, errors: [] };

  try {
    await db.transaction(async (tx) => {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];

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

        const existing = await tx.prepare(
          `SELECT item_id FROM items WHERE canonical_name ILIKE $1`
        ).get(canonical_name);

        if (existing) {
          await tx.prepare(
            `UPDATE items SET canonical_name=$1, base_unit=$2, unit_rate=$3, unit_conversions=$4, active=1, updated_at=NOW() WHERE item_id=$5`
          ).run(canonical_name, base_unit, unit_rate, unit_conversions, existing.item_id);

          await tx.prepare('DELETE FROM item_aliases WHERE item_id = $1').run(existing.item_id);
          for (const a of aliases)
            await tx.prepare('INSERT INTO item_aliases (item_id, alias) VALUES ($1, $2)').run(existing.item_id, a);

          results.updated++;
        } else {
          const { lastInsertRowid: newId } = await tx.prepare(
            `INSERT INTO items (canonical_name, base_unit, unit_rate, unit_conversions, active) VALUES ($1, $2, $3, $4, 1) RETURNING item_id`
          ).run(canonical_name, base_unit, unit_rate, unit_conversions);

          for (const a of aliases)
            await tx.prepare('INSERT INTO item_aliases (item_id, alias) VALUES ($1, $2)').run(newId, a);

          results.imported++;
        }
      }
    });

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
