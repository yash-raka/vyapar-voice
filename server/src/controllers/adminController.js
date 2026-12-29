const Order = require('../models/Order');
const Bill = require('../models/Bill');
const Product = require('../models/Product');
const User = require('../models/User');
const Settings = require('../models/Settings');
const TranscriptLog = require('../models/TranscriptLog');

exports.getDashboardStats = async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      pendingVerifications,
      totalBills,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      orderRevenueAgg,
      billRevenueAgg,
      todayOrdersCount,
      todayBillsCount,
      recentOrders,
      recentBills,
      totalLogs,
      matchedLogs,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ paymentStatus: 'pending_verification' }),
      Bill.countDocuments({ status: { $ne: 'cancelled' } }),
      Product.countDocuments({ isActive: true }),
      Product.find({ isActive: true, stock: { $lte: 25 } })
        .select('name stock unit category wholesalePrice')
        .limit(8)
        .lean(),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$pricing.totalAmount' } } },
      ]),
      Bill.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Bill.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.find()
        .populate('customer', 'fullName businessName')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Bill.find()
        .populate('billingUser', 'fullName username')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      TranscriptLog.countDocuments(),
      TranscriptLog.countDocuments({ matched: true }),
    ]);

    const orderRevenue = orderRevenueAgg[0]?.total || 0;
    const posRevenue = billRevenueAgg[0]?.total || 0;

    res.json({
      stats: {
        totalRevenue: Number((orderRevenue + posRevenue).toFixed(2)),
        orderRevenue: Number(orderRevenue.toFixed(2)),
        posRevenue: Number(posRevenue.toFixed(2)),
        totalOrders,
        todayOrdersCount,
        pendingVerifications,
        totalBills,
        todayBillsCount,
        totalProducts,
        totalCustomers,
        voiceMatchRate: totalLogs > 0 ? Math.round((matchedLogs / totalLogs) * 100) : 100,
        totalVoiceLogs: totalLogs,
      },
      lowStockProducts,
      recentOrders,
      recentBills,
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    res.status(500).json({ message: 'Failed to load dashboard stats' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role && role !== 'all' ? { role } : {};
    const users = await User.find(filter)
      .select('-passwordHash -refreshToken')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

exports.createStaffUser = async (req, res) => {
  try {
    const { fullName, username, email, phone, password, role = 'billing' } = req.body;
    if (!fullName || !password || (!email && !username)) {
      return res.status(400).json({ message: 'Full name, password, and username or email are required' });
    }
    const user = await User.create({
      fullName,
      businessName: 'WholeSaleMart Staff',
      username: username?.toLowerCase().trim(),
      email: email?.toLowerCase().trim(),
      phone: phone?.trim(),
      passwordHash: password,
      role: ['billing', 'admin', 'customer'].includes(role) ? role : 'billing',
      isActive: true,
      isVerified: true,
    });
    res.status(201).json({
      user: {
        _id: user._id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create user' });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }
    user.isActive = !user.isActive;
    await user.save();
    res.json({ user: { _id: user._id, isActive: user.isActive } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update user status' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete your own admin account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted successfully', userId: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

exports.getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne().lean();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load settings' });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings(req.body);
    } else {
      Object.assign(settings, req.body);
    }
    await settings.save();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update settings' });
  }
};
