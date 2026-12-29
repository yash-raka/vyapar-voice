const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

const requireAdmin = requireRole('admin');
const requireBillingOrAdmin = requireRole('billing', 'admin');

module.exports = { requireRole, requireAdmin, requireBillingOrAdmin };
