const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { requireRole }       = require('../middleware/roleGuard');

const router = express.Router();

const SHOP_NAME    = process.env.SHOP_NAME    || 'YOUR SHOP NAME';
const SHOP_TAGLINE = process.env.SHOP_TAGLINE || 'Wholesale Daily Products';
const W = 42;
const SEP  = '='.repeat(W);
const DASH = '-'.repeat(W);

const center = t => ' '.repeat(Math.max(0, Math.floor((W - t.length) / 2))) + t;
const pr     = (t, w) => String(t).substring(0, w).padEnd(w);
const pl     = (t, w) => String(t).substring(0, w).padStart(w);

router.post('/', authenticateToken, requireRole('billing'), async (req, res) => {
  const db = req.app.locals.db;
  const { bill_data } = req.body;
  if (!bill_data) return res.status(400).json({ error: 'bill_data required' });

  const { bill_id, line_items = [], total = 0, created_at } = bill_data;

  const now     = created_at ? new Date(created_at) : new Date();
  const dateStr = now.toLocaleDateString('en-IN', { day:'2-digit', month:'2-digit', year:'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true });
  const billNum = bill_id ? String(bill_id).padStart(5,'0') : '-----';

  let r = '';
  r += SEP + '\n';
  r += center(SHOP_NAME)    + '\n';
  r += center(SHOP_TAGLINE) + '\n';
  r += SEP + '\n';
  r += `Date: ${dateStr}    Time: ${timeStr}\n`;
  r += `Bill No: ${billNum}\n`;
  r += DASH + '\n';
  r += pr('Item',18) + pl('Qty',7) + pl('Rate',8) + pl('Total',9) + '\n';
  r += DASH + '\n';

  let computed = 0;
  for (const l of line_items) {
    const name  = l.canonical_name || `Item #${l.item_id}`;
    const qty   = `${Number(l.qty_in_base_units)}${l.unit_at_entry}`;
    const rate  = `\u20B9${Number(l.rate_at_sale)}`;
    const tot   = `\u20B9${Number(l.line_total).toFixed(2)}`;
    computed   += Number(l.line_total);
    if (name.length > 18) {
      r += name + '\n';
      r += pr('',18) + pl(qty,7) + pl(rate,8) + pl(tot,9) + '\n';
    } else {
      r += pr(name,18) + pl(qty,7) + pl(rate,8) + pl(tot,9) + '\n';
    }
  }

  r += DASH + '\n';
  r += pr('GRAND TOTAL:', 32) + pl(`\u20B9${(Number(total)||computed).toFixed(2)}`, 10) + '\n';
  r += SEP + '\n';
  r += center('Thank you for your business!') + '\n';
  r += center('-- Come Again --') + '\n';
  r += SEP + '\n';

  if (bill_id) {
    try { await db.prepare(`UPDATE bills SET status='printed', updated_at=NOW() WHERE bill_id=$1`).run(bill_id); } catch(_){}
  }

  res.json({ success: true, preview_text: r, bill_id });
});

module.exports = router;
