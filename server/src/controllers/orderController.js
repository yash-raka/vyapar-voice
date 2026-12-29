const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const { publishEvent, publishAlert } = require('../config/aws');

exports.createOrder = async (req, res) => {
  try {
    const { items, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item' });
    }

    const settings = (await Settings.findOne().lean()) || { gstPercentage: 0, minimumOrderValue: 0 };
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId || item.product);
      if (!product || !product.isActive) {
        return res.status(404).json({ message: `Product not available: ${item.productName || item.productId}` });
      }
      const qty = Number(item.quantity);
      if (isNaN(qty) || qty < product.moq) {
        return res.status(400).json({
          message: `${product.name} requires a minimum order quantity of ${product.moq} ${product.unit}`,
        });
      }
      if (product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
        });
      }

      const lineTotal = Number((product.wholesalePrice * qty).toFixed(2));
      subtotal += lineTotal;
      orderItems.push({
        product: product._id,
        productName: product.name,
        productImage: product.image?.url,
        unit: product.unit,
        quantity: qty,
        wholesalePrice: product.wholesalePrice,
        lineTotal,
      });

      product.stock -= qty;
      await product.save();
    }

    const gstAmount = Number(((subtotal * (settings.gstPercentage || 0)) / 100).toFixed(2));
    const totalAmount = Number((subtotal + gstAmount).toFixed(2));

    const order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      pricing: {
        subtotal: Number(subtotal.toFixed(2)),
        gstAmount,
        deliveryCharge: 0,
        totalAmount,
      },
      deliveryAddress: deliveryAddress || {
        businessName: req.user.businessName,
        contactPerson: req.user.fullName,
        phone: req.user.phone,
        ...(req.user.address || {}),
      },
      statusHistory: [{ status: 'awaiting_payment', changedBy: req.user._id }],
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('new_order', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        customerName: req.user.businessName || req.user.fullName,
        totalAmount: order.pricing.totalAmount,
      });
    }

    publishEvent('ORDER_CREATED', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerName: req.user.businessName || req.user.fullName,
      totalAmount: order.pricing.totalAmount,
    });
    publishAlert(
      `New B2B Order ${order.orderNumber}`,
      `Order ${order.orderNumber} placed by ${req.user.businessName || req.user.fullName} for INR ${order.pricing.totalAmount}`
    );

    res.status(201).json({ order });
  } catch (err) {
    console.error('createOrder error:', err);
    res.status(500).json({ message: err.message || 'Failed to place order' });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'fullName businessName email phone')
      .lean();
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (
      req.user.role !== 'admin' &&
      order.customer?._id?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch order' });
  }
};

exports.uploadPaymentProof = async (req, res) => {
  try {
    const { screenshotUrl, screenshotPublicId, upiTransactionId } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.customer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    order.paymentProof = {
      screenshotUrl,
      screenshotPublicId,
      upiTransactionId,
      uploadedAt: new Date(),
    };
    order.paymentStatus = 'pending_verification';
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('payment_uploaded', {
        orderId: order._id,
        orderNumber: order.orderNumber,
      });
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload payment proof' });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const { status, paymentStatus, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.orderStatus = status;
    if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'deliveryAddress.businessName': regex },
        { 'deliveryAddress.contactPerson': regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 25);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'fullName businessName phone email')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      orders,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus, adminNotes } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (orderStatus) {
      order.orderStatus = orderStatus;
      order.statusHistory.push({
        status: orderStatus,
        changedBy: req.user._id,
        changedAt: new Date(),
      });
    }
    if (adminNotes !== undefined) order.adminNotes = adminNotes;
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order._id}`).emit('order_status_updated', {
        orderId: order._id,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      });
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order status' });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { action, rejectionReason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (action === 'approve') {
      order.paymentStatus = 'approved';
      order.orderStatus = 'payment_verified';
      order.paymentRejectionReason = undefined;
      order.statusHistory.push({ status: 'payment_verified', changedBy: req.user._id });
    } else if (action === 'reject') {
      order.paymentStatus = 'rejected';
      order.paymentRejectionReason = rejectionReason || 'Payment verification failed';
    } else {
      return res.status(400).json({ message: 'Invalid action. Use approve or reject.' });
    }

    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order._id}`).emit('order_status_updated', {
        orderId: order._id,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      });
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to verify payment' });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({ message: 'Order deleted successfully', orderId: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete order' });
  }
};

exports.cancelMyOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (['delivered', 'cancelled'].includes(order.orderStatus)) {
      return res.status(400).json({ message: `Order cannot be cancelled (currently ${order.orderStatus})` });
    }

    for (const item of order.items) {
      if (item.product) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }).catch(() => {});
      }
    }

    order.orderStatus = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      changedBy: req.user._id,
      changedAt: new Date(),
    });
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order._id}`).emit('order_status_updated', {
        orderId: order._id,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      });
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel order' });
  }
};
