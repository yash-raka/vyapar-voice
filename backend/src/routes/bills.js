const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

function getBillById(db, id) {
  const bill = db.prepare('SELECT * FROM bills WHERE bill_id = ?').get(id);
  if (!bill) return null;
  const lines = db.prepare(`
    SELECT bli.*, i.canonical_name, i.base_unit
    FROM bill_line_items bli
    JOIN items i ON bli.item_id = i.item_id
    WHERE bli.bill_id = ?
    ORDER BY bli.line_id
  `).all(id);
  return { ...bill, line_items: lines };
}

router.post('/', authenticateToken, requireRole('billing'), (req, res) => {
  const db = req.app.locals.db;
  const { line_items = [], total = 0, status = 'confirmed' } = req.body;

  const create = db.transaction(() => {
    const { lastInsertRowid: billId } = db.prepare(
      `INSERT INTO bills (billing_user_id, status, total) VALUES (?, ?, ?)`
    ).run(req.user.user_id, status, Number(total));

    for (const l of line_items) {
      db.prepare(`INSERT INTO bill_line_items (bill_id,item_id,qty_in_base_units,unit_at_entry,rate_at_sale,line_total) VALUES (?,?,?,?,?,?)`)
        .run(billId, l.item_id, l.qty_in_base_units, l.unit_at_entry, l.rate_at_sale, l.line_total);
    }
    return billId;
  });

  const billId = create();
  res.status(201).json(getBillById(db, billId));
});

router.get('/:id', authenticateToken, requireRole('billing'), (req, res) => {
  const db   = req.app.locals.db;
  const bill = getBillById(db, req.params.id);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  res.json(bill);
});

router.put('/:id', authenticateToken, requireRole('billing'), (req, res) => {
  const db = req.app.locals.db;
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM bills WHERE bill_id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Bill not found' });

  const { line_items, total, status } = req.body;

  const update = db.transaction(() => {
    db.prepare(`UPDATE bills SET total=?, status=?, updated_at=datetime('now') WHERE bill_id=?`)
      .run(
        total  !== undefined ? Number(total) : existing.total,
        status !== undefined ? status        : existing.status,
        id
      );

    if (line_items !== undefined) {
      db.prepare('DELETE FROM bill_line_items WHERE bill_id = ?').run(id);
      for (const l of line_items) {
        db.prepare(`INSERT INTO bill_line_items (bill_id,item_id,qty_in_base_units,unit_at_entry,rate_at_sale,line_total) VALUES (?,?,?,?,?,?)`)
          .run(id, l.item_id, l.qty_in_base_units, l.unit_at_entry, l.rate_at_sale, l.line_total);
      }
    }
  });

  update();
  res.json(getBillById(db, id));
});

module.exports = router;
