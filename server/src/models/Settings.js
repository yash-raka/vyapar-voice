const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    upiQrCode: {
      url: String,
      publicId: String,
      upiId: { type: String, default: 'wholesalemart@upi' },
      accountName: { type: String, default: 'WholeSaleMart Enterprise' },
    },
    storeName: { type: String, default: 'WholeSaleMart & VoicePOS' },
    storeTagline: { type: String, default: 'B2B Wholesale & AI Voice Billing' },
    storePhone: { type: String, default: '+91 98765 43210' },
    storeAddress: { type: String, default: 'APMC Market Yard, Pune, Maharashtra' },
    minimumOrderValue: { type: Number, default: 500 },
    gstPercentage: { type: Number, default: 5 },
    announcement: { type: String, default: 'Welcome to WholeSaleMart! Bulk rates + AI Voice POS.' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
