import { Router } from 'express';
import {
  createSampleSubmission,
  listSampleApprovals,
  updateSampleStatus,
} from '../controllers/sampleApprovalController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireVerifiedSupplier } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);
router.post('/', authorizeRoles('supplier'), requireVerifiedSupplier, createSampleSubmission);
router.get('/', listSampleApprovals);
router.patch('/:id/status', authorizeRoles('customer', 'admin'), updateSampleStatus);

export default router;
