const Bill = require('../models/Bill');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const { publishEvent, publishAlert } = require('../config/aws');

exports.createBill = async (req, res) => {
  try {
    const {
      line_items = [],
      lineItems = [],
      customerName,
      customerPhone,
      paymentMethod = 'cash',
      status = 'confirmed',
      gstPercentage = 0,
      discountAmount = 0,
      notes,
    } = req.body;

    const rawLines = lineItems.length ? lineItems : line_items;
    if (!Array.isArray(rawLines) || rawLines.length === 0) {
      return res.status(400).json({ message: 'Bill must contain at least one item' });
    }

    let subtotal = 0;
    const normalizedLines = [];

    for (const l of rawLines) {
      const qtyBase = Number(l.qtyInBaseUnits ?? l.qty_in_base_units);
      const rate = Number(l.rateAtSale ?? l.rate_at_sale);
      const lineTotal = Number((l.lineTotal ?? l.line_total ?? qtyBase * rate).toFixed(2));
      subtotal += lineTotal;

      const productId = l.product || l.item_id;
      normalizedLines.push({
        product: productId,
        canonicalName: l.canonicalName || l.canonical_name || 'Item',
        baseUnit: l.baseUnit || l.base_unit || l.unitAtEntry || l.unit_at_entry || 'kg',
        qtyInBaseUnits: qtyBase,
        unitAtEntry: l.unitAtEntry || l.unit_at_entry || l.baseUnit || 'kg',
        rateAtSale: rate,
        lineTotal,
      });

      if (productId && status !== 'draft') {
        await Product.findByIdAndUpdate(productId, {
          $inc: { stock: -Math.max(0, qtyBase) },
        }).catch(() => {});
      }
    }

    subtotal = Number(subtotal.toFixed(2));
    const gstPct = Number(gstPercentage) || 0;
    const gstAmount = Number(((subtotal * gstPct) / 100).toFixed(2));
    const discount = Number(discountAmount) || 0;
    const total = Math.max(0, Number((subtotal + gstAmount - discount).toFixed(2)));

    const bill = await Bill.create({
      billingUser: req.user._id,
      customerName: customerName?.trim() || 'Walk-in Customer',
      customerPhone: customerPhone?.trim(),
      paymentMethod,
      status,
      lineItems: normalizedLines,
      subtotal,
      gstPercentage: gstPct,
      gstAmount,
      discountAmount: discount,
      total,
      notes,
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('new_bill', {
        billId: bill._id,
        billNumber: bill.billNumber,
        customerName: bill.customerName,
        total: bill.total,
      });
    }

    publishEvent('BILL_CREATED', {
      billId: bill._id,
      billNumber: bill.billNumber,
      customerName: bill.customerName,
      total: bill.total,
    });
    publishAlert(
      `New Voice Bill ${bill.billNumber}`,
      `POS Bill ${bill.billNumber} for ${bill.customerName}: INR ${bill.total}`
    );

    res.status(201).json({ bill });
  } catch (err) {
    console.error('createBill error:', err);
    res.status(500).json({ message: err.message || 'Failed to create bill' });
  }
};

exports.getBills = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ billNumber: regex }, { customerName: regex }, { customerPhone: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 25);

    const [bills, total] = await Promise.all([
      Bill.find(filter)
        .populate('billingUser', 'fullName username role')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Bill.countDocuments(filter),
    ]);

    res.json({
      bills,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch bills' });
  }
};

exports.getBillById = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate('billingUser', 'fullName username')
      .lean();
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    res.json({ bill });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch bill' });
  }
};

exports.updateBill = async (req, res) => {
  try {
    const bill = await Bill.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    res.json({ bill });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update bill' });
  }
};

exports.printThermalReceipt = async (req, res) => {
  try {
    const { bill_data, billId } = req.body;
    let bill = bill_data;

    if (!bill && (billId || req.params.id)) {
      bill = await Bill.findById(billId || req.params.id).lean();
    }
    if (!bill) {
      return res.status(400).json({ message: 'bill_data or billId required' });
    }

    const settings = (await Settings.findOne().lean()) || {};
    const SHOP_NAME = settings.storeName || process.env.SHOP_NAME || 'WholeSaleMart & VoicePOS';
    const SHOP_TAGLINE = settings.storeTagline || process.env.SHOP_TAGLINE || 'B2B Wholesale & AI Voice Billing';
    const W = 42;
    const SEP = '='.repeat(W);
    const DASH = '-'.repeat(W);

    const center = (t) => ' '.repeat(Math.max(0, Math.floor((W - String(t).length) / 2))) + t;
    const pr = (t, w) => String(t).substring(0, w).padEnd(w);
    const pl = (t, w) => String(t).substring(0, w).padStart(w);

    const now = bill.createdAt ? new Date(bill.createdAt) : new Date();
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    const billNum = bill.billNumber || (bill._id ? String(bill._id).slice(-6).toUpperCase() : 'DRAFT');

    let r = '';
    r += SEP + '\n';
    r += center(SHOP_NAME) + '\n';
    r += center(SHOP_TAGLINE) + '\n';
    r += SEP + '\n';
    r += `Date: ${dateStr}    Time: ${timeStr}\n`;
    r += `Bill No: ${billNum}\n`;
    if (bill.customerName) r += `Customer: ${bill.customerName}\n`;
    r += DASH + '\n';
    r += pr('Item', 18) + pl('Qty', 7) + pl('Rate', 8) + pl('Total', 9) + '\n';
    r += DASH + '\n';

    const lines = bill.lineItems || bill.line_items || [];
    let computed = 0;
    for (const l of lines) {
      const name = l.canonicalName || l.canonical_name || 'Item';
      const qtyNum = Number(l.qtyInBaseUnits ?? l.qty_in_base_units ?? 0);
      const unit = l.unitAtEntry || l.unit_at_entry || '';
      const qty = `${qtyNum}${unit}`;
      const rate = `₹${Number(l.rateAtSale ?? l.rate_at_sale ?? 0)}`;
      const lineTot = Number(l.lineTotal ?? l.line_total ?? 0);
      const tot = `₹${lineTot.toFixed(2)}`;
      computed += lineTot;
      if (name.length > 18) {
        r += name + '\n';
        r += pr('', 18) + pl(qty, 7) + pl(rate, 8) + pl(tot, 9) + '\n';
      } else {
        r += pr(name, 18) + pl(qty, 7) + pl(rate, 8) + pl(tot, 9) + '\n';
      }
    }

    r += DASH + '\n';
    if (bill.gstAmount > 0) {
      r += pr(`GST (${bill.gstPercentage || 0}%):`, 32) + pl(`₹${Number(bill.gstAmount).toFixed(2)}`, 10) + '\n';
    }
    if (bill.discountAmount > 0) {
      r += pr('Discount:', 32) + pl(`-₹${Number(bill.discountAmount).toFixed(2)}`, 10) + '\n';
    }
    r += pr('GRAND TOTAL:', 32) + pl(`₹${(Number(bill.total) || computed).toFixed(2)}`, 10) + '\n';
    r += SEP + '\n';
    r += center('Thank you for your business!') + '\n';
    r += center('-- Come Again --') + '\n';
    r += SEP + '\n';

    const targetId = bill._id || billId || req.params.id;
    if (targetId) {
      await Bill.findByIdAndUpdate(targetId, { status: 'printed' }).catch(() => {});
    }

    res.json({ success: true, preview_text: r, billId: targetId });
  } catch (err) {
    console.error('printThermalReceipt error:', err);
    res.status(500).json({ message: 'Failed to generate receipt' });
  }
};

exports.deleteBill = async (req, res) => {
  try {
    const bill = await Bill.findByIdAndDelete(req.params.id);
    if (!bill) {
      return res.status(404).json({ message: 'Bill not found' });
    }
    res.json({ message: 'Bill deleted successfully', billId: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete bill' });
  }
};
