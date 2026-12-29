const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateTokens = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '8h' }
  );
  const refreshToken = jwt.sign(
    { userId, role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  return { accessToken, refreshToken };
};

const formatUser = (user) => ({
  _id: user._id,
  id: user._id,
  role: user.role,
  username: user.username,
  fullName: user.fullName,
  businessName: user.businessName,
  email: user.email,
  phone: user.phone,
  address: user.address,
  gstNumber: user.gstNumber,
  isActive: user.isActive,
  isVerified: user.isVerified,
});

exports.register = async (req, res) => {
  try {
    const { fullName, businessName, email, phone, password, address, gstNumber } = req.body;

    if (!fullName || !phone || !password) {
      return res.status(400).json({ message: 'Full name, phone, and password are required' });
    }

    const orConditions = [{ phone: phone.trim() }];
    if (email && email.trim()) {
      orConditions.push({ email: email.toLowerCase().trim() });
    }

    const existing = await User.findOne({ $or: orConditions });
    if (existing) {
      return res.status(409).json({ message: 'An account with this phone or email already exists' });
    }

    const user = new User({
      fullName: fullName.trim(),
      businessName: businessName?.trim() || `${fullName.trim()} Enterprises`,
      email: email ? email.toLowerCase().trim() : undefined,
      phone: phone.trim(),
      passwordHash: password,
      address,
      gstNumber,
      role: 'customer',
      isActive: true,
    });

    const { accessToken, refreshToken } = generateTokens(user._id, user.role);
    user.refreshToken = refreshToken;
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      accessToken,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: err.message || 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const identifier = (req.body.identifier || req.body.email || req.body.username || req.body.phone || '').trim();
    const { password, requiredRole } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Login identifier and password are required' });
    }

    const lower = identifier.toLowerCase();
    const user = await User.findOne({
      $or: [{ email: lower }, { username: lower }, { phone: identifier }],
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact admin.' });
    }

    if (requiredRole && user.role !== requiredRole) {
      return res.status(403).json({ message: `This portal requires ${requiredRole} access` });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id, user.role);
    user.refreshToken = refreshToken;
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      accessToken,
      token: accessToken,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login failed' });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ message: 'No refresh token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive || user.refreshToken !== token) {
      return res.status(403).json({ message: 'Invalid refresh token' });
    }

    const tokens = generateTokens(user._id, user.role);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken: tokens.accessToken, user: formatUser(user) });
  } catch (err) {
    res.status(403).json({ message: 'Refresh token expired or invalid' });
  }
};

exports.logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      await User.findOneAndUpdate({ refreshToken: token }, { refreshToken: null });
    }
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Logout failed' });
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};
