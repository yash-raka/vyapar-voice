const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

async function getBillById(db, id) {
  const bill = await db.prepare('SELECT * FROM bills WHERE bill_id = $1').get(id);
  if (!bill) return null;
  const lines = await db.prepare(`
    SELECT bli.*, i.canonical_name, i.base_unit
    FROM bill_line_items bli
    JOIN items i ON bli.item_id = i.item_id
    WHERE bli.bill_id = $1
    ORDER BY bli.line_id
  `).all(id);
  return { ...bill, line_items: lines };
}

router.post('/', authenticateToken, requireRole('billing'), async (req, res) => {
  const db = req.app.locals.db;
  const { line_items = [], total = 0, status = 'confirmed' } = req.body;

  try {
    const billId = await db.transaction(async (tx) => {
      const { lastInsertRowid } = await tx.prepare(
        `INSERT INTO bills (billing_user_id, status, total) VALUES ($1, $2, $3) RETURNING bill_id`
      ).run(req.user.user_id, status, Number(total));

      for (const l of line_items) {
        await tx.prepare(`INSERT INTO bill_line_items (bill_id,item_id,qty_in_base_units,unit_at_entry,rate_at_sale,line_total) VALUES ($1,$2,$3,$4,$5,$6)`)
          .run(lastInsertRowid, l.item_id, l.qty_in_base_units, l.unit_at_entry, l.rate_at_sale, l.line_total);
      }
      return lastInsertRowid;
    });

    res.status(201).json(await getBillById(db, billId));
  } catch (error) {
    res.status(500).json({ error: 'Failed to create bill' });
  }
});

router.get('/:id', authenticateToken, requireRole('billing'), async (req, res) => {
  const db   = req.app.locals.db;
  const bill = await getBillById(db, req.params.id);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  res.json(bill);
});

router.put('/:id', authenticateToken, requireRole('billing'), async (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = await db.prepare('SELECT * FROM bills WHERE bill_id = $1').get(id);
  if (!existing) return res.status(404).json({ error: 'Bill not found' });

  const { line_items, total, status } = req.body;

  try {
    await db.transaction(async (tx) => {
      await tx.prepare(`UPDATE bills SET total=$1, status=$2, updated_at=NOW() WHERE bill_id=$3`)
        .run(
          total  !== undefined ? Number(total) : existing.total,
          status !== undefined ? status        : existing.status,
          id
        );

      if (line_items !== undefined) {
        await tx.prepare('DELETE FROM bill_line_items WHERE bill_id = $1').run(id);
        for (const l of line_items) {
          await tx.prepare(`INSERT INTO bill_line_items (bill_id,item_id,qty_in_base_units,unit_at_entry,rate_at_sale,line_total) VALUES ($1,$2,$3,$4,$5,$6)`)
            .run(id, l.item_id, l.qty_in_base_units, l.unit_at_entry, l.rate_at_sale, l.line_total);
        }
      }
    });

    res.json(await getBillById(db, id));
  } catch (error) {
    res.status(500).json({ error: 'Failed to update bill' });
  }
});

module.exports = router;
