const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  productName: { type: String, required: true },
  productImage: { type: String },
  unit: { type: String },
  quantity: { type: Number, required: true, min: 1 },
  wholesalePrice: { type: Number, required: true },
  lineTotal: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [orderItemSchema],
    pricing: {
      subtotal: { type: Number, required: true },
      gstAmount: { type: Number, default: 0 },
      deliveryCharge: { type: Number, default: 0 },
      totalAmount: { type: Number, required: true },
    },
    deliveryAddress: {
      businessName: String,
      contactPerson: String,
      phone: String,
      street: String,
      area: String,
      city: String,
      pincode: String,
    },
    paymentProof: {
      screenshotUrl: String,
      screenshotPublicId: String,
      uploadedAt: Date,
      upiTransactionId: String,
    },
    paymentStatus: {
      type: String,
      enum: ['pending_upload', 'pending_verification', 'approved', 'rejected'],
      default: 'pending_upload',
    },
    paymentRejectionReason: String,
    orderStatus: {
      type: String,
      enum: [
        'awaiting_payment',
        'payment_verified',
        'packing',
        'out_for_delivery',
        'delivered',
        'cancelled',
      ],
      default: 'awaiting_payment',
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    adminNotes: String,
  },
  { timestamps: true }
);

orderSchema.pre('save', async function () {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    const year = new Date().getFullYear();
    this.orderNumber = `ORD-${year}-${String(count + 1).padStart(6, '0')}`;
  }
});

module.exports = mongoose.model('Order', orderSchema);
