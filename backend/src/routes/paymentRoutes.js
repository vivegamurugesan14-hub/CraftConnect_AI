import { Router } from 'express';
import {
  createSimulatedPayment,
  getPaymentById,
  requestRefund,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);
router.post('/', authorizeRoles('customer', 'admin'), createSimulatedPayment);
router.get('/:id', authorizeRoles('customer', 'admin'), getPaymentById);
router.post('/:id/refund', authorizeRoles('customer', 'admin'), requestRefund);

export default router;
