import { Router } from 'express';
import {
  compareQuotations,
  getQuotationRequestById,
  listQuotationRequests,
  requestQuotations,
  respondToRfq,
  reviseQuotation,
  selectQuotationsAndCreateOrder,
  submitQuotation,
  withdrawQuotation,
} from '../controllers/quotationController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  authorizeRoles,
  requireCompanyMembership,
  requireVerifiedSupplier,
} from '../middleware/roleMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import {
  createRfqSchema,
  reviseQuotationSchema,
  selectQuotationsSchema,
  submitQuotationSchema,
} from '../validators/quotationValidator.js';

const router = Router();

router.use(protect);

router.post(
  '/request',
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  validateSchema(createRfqSchema),
  requestQuotations
);
router.get('/requests', listQuotationRequests);
router.get('/requests/:id', getQuotationRequestById);
router.patch('/requests/:id/respond', authorizeRoles('supplier'), requireVerifiedSupplier, respondToRfq);

router.post(
  '/submit',
  authorizeRoles('supplier'),
  requireVerifiedSupplier,
  validateSchema(submitQuotationSchema),
  submitQuotation
);
router.put(
  '/:id/revise',
  authorizeRoles('supplier'),
  requireVerifiedSupplier,
  validateSchema(reviseQuotationSchema),
  reviseQuotation
);
router.post('/:id/withdraw', authorizeRoles('supplier'), requireVerifiedSupplier, withdrawQuotation);

router.get('/compare/:requestId', authorizeRoles('customer', 'admin'), compareQuotations);
router.post(
  '/select',
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  validateSchema(selectQuotationsSchema),
  selectQuotationsAndCreateOrder
);

export default router;
