const mongoose = require('mongoose');

const CATEGORIES = [
  'Grains & Pulses',
  'Vegetables & Produce',
  'Oils',
  'Spices & Masalas',
  'Packaged Food',
  'Cold Drinks & Beverages',
  'Personal Care',
  'Household Cleaning',
  'Snacks & Namkeen',
  'Dairy & Bakery',
  'Other',
];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES, default: 'Other' },
    brand: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 500 },
    image: {
      url: { type: String },
      publicId: { type: String },
    },
    wholesalePrice: { type: Number, required: true, min: 0.01 },
    mrp: { type: Number },
    unit: { type: String, required: true, trim: true, default: 'kg' },
    unitConversions: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    aliases: [{ type: String, trim: true, lowercase: true }],
    moq: { type: Number, required: true, min: 1, default: 1 },
    moqLabel: { type: String, trim: true },
    stock: { type: Number, default: 999, min: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    tags: [{ type: String, trim: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', tags: 'text', brand: 'text', description: 'text', aliases: 'text' });

module.exports = mongoose.model('Product', productSchema);
module.exports.CATEGORIES = CATEGORIES;
