import { Router } from 'express';
import {
  approveProductAdmin,
  getAdminDashboard,
  getAnalyticsAdmin,
  getAuditLogsAdmin,
  getRankingWeightsAdmin,
  listCustomersAdmin,
  listOrdersAdmin,
  listProductsAdmin,
  listSuppliersAdmin,
  listSustainabilityEvidenceAdmin,
  reviewFlaggedQuotationAdmin,
  reviewSustainabilityEvidenceAdmin,
  updateRankingWeightsAdmin,
  verifySupplierAdmin,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/customers', listCustomersAdmin);
router.get('/suppliers', listSuppliersAdmin);
router.patch('/suppliers/:id/verification', verifySupplierAdmin);
router.get('/products', listProductsAdmin);
router.patch('/products/:id/approval', approveProductAdmin);
router.get('/sustainability', listSustainabilityEvidenceAdmin);
router.patch('/sustainability/:id/review', reviewSustainabilityEvidenceAdmin);
router.get('/orders', listOrdersAdmin);
router.get('/analytics', getAnalyticsAdmin);
router.patch('/quotations/:id/review-anomaly', reviewFlaggedQuotationAdmin);
router.get('/audit-logs', getAuditLogsAdmin);
router.get('/ranking-weights', getRankingWeightsAdmin);
router.put('/ranking-weights', updateRankingWeightsAdmin);

export default router;
