const express = require('express');
const router = express.Router();
const logController = require('../controllers/logController');
const authenticateToken = require('../middleware/authenticateToken');
const { requireBillingOrAdmin } = require('../middleware/requireRole');

router.use(authenticateToken, requireBillingOrAdmin);

router.post('/', logController.createLog);
router.get('/', logController.getLogs);

module.exports = router;
