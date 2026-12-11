import { Router } from 'express';
import {
  addOrderException,
  approveSupplierReplacement,
  cancelOrder,
  createOrder,
  downloadOrderPdf,
  getAlternativeSuppliers,
  getOrderById,
  listOrders,
  listPurchaseOrders,
  updateHamperAssemblyStatus,
  updatePurchaseOrderStatus,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireCompanyMembership } from '../middleware/roleMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import { createOrderSchema, updatePoStatusSchema } from '../validators/orderValidator.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  validateSchema(createOrderSchema),
  createOrder
);
router.get('/', listOrders);
router.get('/purchase-orders', listPurchaseOrders);
router.patch(
  '/purchase-orders/:id/status',
  authorizeRoles('supplier', 'admin'),
  validateSchema(updatePoStatusSchema),
  updatePurchaseOrderStatus
);
router.get('/purchase-orders/:poId/alternatives', authorizeRoles('customer', 'admin'), getAlternativeSuppliers);
router.post('/purchase-orders/:poId/replace', authorizeRoles('customer', 'admin'), approveSupplierReplacement);

router.get('/:id/pdf', downloadOrderPdf);
router.patch('/:id/assembly', authorizeRoles('admin', 'customer'), updateHamperAssemblyStatus);
router.post('/:id/exceptions', addOrderException);
router.post('/:id/cancel', authorizeRoles('customer', 'admin'), cancelOrder);
router.get('/:id', getOrderById);

export default router;
