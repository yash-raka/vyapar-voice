const mongoose = require('mongoose');

const billLineItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  canonicalName: { type: String, required: true },
  baseUnit: { type: String, default: 'kg' },
  qtyInBaseUnits: { type: Number, required: true, min: 0.001 },
  unitAtEntry: { type: String, required: true },
  rateAtSale: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
});

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, unique: true },
    billingUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customerName: { type: String, trim: true, default: 'Walk-in Customer' },
    customerPhone: { type: String, trim: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card', 'credit'],
      default: 'cash',
    },
    status: {
      type: String,
      enum: ['draft', 'confirmed', 'printed', 'cancelled'],
      default: 'confirmed',
    },
    lineItems: [billLineItemSchema],
    subtotal: { type: Number, required: true, default: 0 },
    gstPercentage: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    total: { type: Number, required: true, default: 0 },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

billSchema.pre('save', async function () {
  if (!this.billNumber) {
    const count = await mongoose.model('Bill').countDocuments();
    const year = new Date().getFullYear();
    this.billNumber = `BILL-${year}-${String(count + 1).padStart(5, '0')}`;
  }
});

module.exports = mongoose.model('Bill', billSchema);
