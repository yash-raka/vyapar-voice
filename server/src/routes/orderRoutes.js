const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authenticateToken = require('../middleware/authenticateToken');
const { requireAdmin } = require('../middleware/requireRole');

router.post('/', authenticateToken, orderController.createOrder);
router.get('/my-orders', authenticateToken, orderController.getMyOrders);
router.get('/admin/all', authenticateToken, requireAdmin, orderController.getAllOrders);
router.get('/:id', authenticateToken, orderController.getOrderById);
router.post('/:id/payment-proof', authenticateToken, orderController.uploadPaymentProof);
router.put('/:id/cancel', authenticateToken, orderController.cancelMyOrder);
router.put('/:id/status', authenticateToken, requireAdmin, orderController.updateOrderStatus);
router.put('/:id/verify-payment', authenticateToken, requireAdmin, orderController.verifyPayment);
router.delete('/:id', authenticateToken, requireAdmin, orderController.deleteOrder);

module.exports = router;
