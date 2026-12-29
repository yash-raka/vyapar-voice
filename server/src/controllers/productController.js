const Product = require('../models/Product');
const { slugify } = require('../scripts/seedAll');

const makeUniqueSlug = async (baseName, excludeId = null) => {
  const base = slugify(baseName);
  let candidate = base;
  let counter = 1;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Product.findOne(query).select('_id').lean();
    if (!exists) return candidate;
    candidate = `${base}-${counter++}`;
  }
};

exports.getProducts = async (req, res) => {
  try {
    const {
      category,
      search,
      page = 1,
      limit = 20,
      featured,
      includeInactive,
      sort = '-createdAt',
    } = req.query;

    const filter = {};
    if (includeInactive !== 'true') {
      filter.isActive = true;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (featured === 'true') {
      filter.isFeatured = true;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { brand: regex },
        { description: regex },
        { aliases: regex },
        { tags: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('getProducts error:', err);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
};

exports.getVoiceCatalog = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true })
      .sort({ name: 1 })
      .lean();

    const items = products.map((p) => ({
      _id: p._id,
      item_id: p._id.toString(),
      canonical_name: p.name,
      base_unit: p.unit,
      unit_rate: p.wholesalePrice,
      unit_conversions: p.unitConversions || {},
      aliases: p.aliases || [],
      category: p.category,
      stock: p.stock,
    }));

    res.json({ items });
  } catch (err) {
    console.error('getVoiceCatalog error:', err);
    res.status(500).json({ message: 'Failed to fetch voice catalog' });
  }
};

exports.getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product' });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product' });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const data = req.body;
    const name = data.name || data.canonical_name;
    if (!name) {
      return res.status(400).json({ message: 'Product name is required' });
    }

    const slug = await makeUniqueSlug(name);
    const aliases = Array.isArray(data.aliases)
      ? data.aliases.map((a) => String(a).toLowerCase().trim()).filter(Boolean)
      : typeof data.aliases === 'string'
        ? data.aliases.split(',').map((a) => a.toLowerCase().trim()).filter(Boolean)
        : [];

    const product = await Product.create({
      name: name.trim(),
      slug,
      category: data.category || 'Other',
      brand: data.brand,
      description: data.description,
      image: data.image,
      wholesalePrice: Number(data.wholesalePrice ?? data.unit_rate),
      mrp: data.mrp ? Number(data.mrp) : undefined,
      unit: data.unit || data.base_unit || 'kg',
      unitConversions: data.unitConversions || data.unit_conversions || {},
      aliases,
      moq: Number(data.moq) || 1,
      moqLabel: data.moqLabel,
      stock: data.stock !== undefined ? Number(data.stock) : 999,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      isFeatured: Boolean(data.isFeatured),
      tags: Array.isArray(data.tags) ? data.tags : [],
      createdBy: req.user._id,
    });

    res.status(201).json({ product });
  } catch (err) {
    console.error('createProduct error:', err);
    res.status(400).json({ message: err.message || 'Failed to create product' });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.name) {
      data.slug = await makeUniqueSlug(data.name, req.params.id);
    }
    if (typeof data.aliases === 'string') {
      data.aliases = data.aliases.split(',').map((a) => a.toLowerCase().trim()).filter(Boolean);
    } else if (Array.isArray(data.aliases)) {
      data.aliases = data.aliases.map((a) => String(a).toLowerCase().trim()).filter(Boolean);
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ product });
  } catch (err) {
    console.error('updateProduct error:', err);
    res.status(400).json({ message: err.message || 'Failed to update product' });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted permanently' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product' });
  }
};

exports.bulkImportProducts = async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }

    let created = 0;
    let updated = 0;
    const errors = [];

    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      const name = (raw.name || raw.canonical_name || '').trim();
      const price = Number(raw.wholesalePrice ?? raw.unit_rate);
      if (!name || isNaN(price) || price <= 0) {
        errors.push({ row: i + 1, reason: 'Missing valid name or price' });
        continue;
      }

      const aliases = Array.isArray(raw.aliases)
        ? raw.aliases.map((a) => String(a).toLowerCase().trim()).filter(Boolean)
        : typeof raw.aliases === 'string'
          ? raw.aliases.split(/[|,;]/).map((a) => a.toLowerCase().trim()).filter(Boolean)
          : [];

      let unitConversions = raw.unitConversions || raw.unit_conversions || {};
      if (typeof unitConversions === 'string') {
        try {
          unitConversions = JSON.parse(unitConversions);
        } catch {
          unitConversions = {};
        }
      }

      const existing = await Product.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
      if (existing) {
        existing.wholesalePrice = price;
        existing.unit = raw.unit || raw.base_unit || existing.unit;
        if (aliases.length) existing.aliases = [...new Set([...existing.aliases, ...aliases])];
        if (Object.keys(unitConversions).length) existing.unitConversions = unitConversions;
        if (raw.category) existing.category = raw.category;
        if (raw.stock !== undefined) existing.stock = Number(raw.stock);
        await existing.save();
        updated++;
      } else {
        const slug = await makeUniqueSlug(name);
        await Product.create({
          name,
          slug,
          category: raw.category || 'Other',
          brand: raw.brand,
          description: raw.description,
          wholesalePrice: price,
          mrp: raw.mrp ? Number(raw.mrp) : undefined,
          unit: raw.unit || raw.base_unit || 'kg',
          unitConversions,
          aliases,
          moq: Number(raw.moq) || 1,
          stock: raw.stock !== undefined ? Number(raw.stock) : 999,
          isActive: true,
          createdBy: req.user._id,
        });
        created++;
      }
    }

    res.status(201).json({
      message: `Bulk import complete: ${created} created, ${updated} updated`,
      created,
      updated,
      errors,
    });
  } catch (err) {
    console.error('bulkImportProducts error:', err);
    res.status(500).json({ message: 'Bulk import failed' });
  }
};
