const mongoose = require('mongoose');

const transcriptLogSchema = new mongoose.Schema(
  {
    rawText: { type: String, required: true, trim: true },
    language: { type: String, default: 'mr-IN' },
    commandType: { type: String, default: 'add' },
    matched: { type: Boolean, default: false },
    confidence: { type: Number, default: 0 },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    matchedAlias: { type: String },
    billingUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TranscriptLog', transcriptLogSchema);
