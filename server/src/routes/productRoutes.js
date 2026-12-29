const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authenticateToken = require('../middleware/authenticateToken');
const { requireAdmin, requireBillingOrAdmin } = require('../middleware/requireRole');

router.get('/', productController.getProducts);
router.get('/voice-catalog', authenticateToken, requireBillingOrAdmin, productController.getVoiceCatalog);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/:id', productController.getProductById);

router.post('/', authenticateToken, requireAdmin, productController.createProduct);
router.post('/bulk', authenticateToken, requireAdmin, productController.bulkImportProducts);
router.put('/:id', authenticateToken, requireAdmin, productController.updateProduct);
router.delete('/:id', authenticateToken, requireAdmin, productController.deleteProduct);

module.exports = router;
