const express = require('express');
const router = express.Router();
const billController = require('../controllers/billController');
const authenticateToken = require('../middleware/authenticateToken');
const { requireBillingOrAdmin } = require('../middleware/requireRole');

router.use(authenticateToken, requireBillingOrAdmin);

router.post('/', billController.createBill);
router.get('/', billController.getBills);
router.post('/print', billController.printThermalReceipt);
router.get('/:id', billController.getBillById);
router.put('/:id', billController.updateBill);
router.post('/:id/print', billController.printThermalReceipt);
router.delete('/:id', billController.deleteBill);

module.exports = router;
