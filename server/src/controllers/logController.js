const TranscriptLog = require('../models/TranscriptLog');

exports.createLog = async (req, res) => {
  try {
    const {
      rawText,
      raw_text,
      language = 'mr-IN',
      commandType = 'add',
      matched = false,
      confidence = 0,
      productId,
      item_id,
      matchedAlias,
    } = req.body;

    const text = rawText || raw_text;
    if (!text) {
      return res.status(400).json({ message: 'rawText is required' });
    }

    const log = await TranscriptLog.create({
      rawText: text.trim(),
      language,
      commandType,
      matched: Boolean(matched),
      confidence: Number(confidence) || 0,
      product: productId || item_id || null,
      matchedAlias,
      billingUser: req.user?._id,
    });

    res.status(201).json({ log });
  } catch (err) {
    console.error('createLog error:', err);
    res.status(500).json({ message: 'Failed to create transcript log' });
  }
};

exports.getLogs = async (req, res) => {
  try {
    const { matched, language, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (matched === 'true') filter.matched = true;
    if (matched === 'false') filter.matched = false;
    if (language && language !== 'all') filter.language = language;
    if (search && search.trim()) {
      filter.rawText = new RegExp(search.trim(), 'i');
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, parseInt(limit, 10) || 50);

    const [logs, total, totalAll, matchedAll, byLang] = await Promise.all([
      TranscriptLog.find(filter)
        .populate('product', 'name unit wholesalePrice')
        .populate('billingUser', 'fullName username')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      TranscriptLog.countDocuments(filter),
      TranscriptLog.countDocuments(),
      TranscriptLog.countDocuments({ matched: true }),
      TranscriptLog.aggregate([
        { $group: { _id: '$language', count: { $sum: 1 }, matched: { $sum: { $cond: ['$matched', 1, 0] } } } },
      ]),
    ]);

    res.json({
      logs,
      analytics: {
        totalLogs: totalAll,
        matchedLogs: matchedAll,
        unmatchedLogs: totalAll - matchedAll,
        matchRate: totalAll > 0 ? Math.round((matchedAll / totalAll) * 100) : 0,
        byLanguage: byLang,
      },
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error('getLogs error:', err);
    res.status(500).json({ message: 'Failed to fetch transcript logs' });
  }
};
