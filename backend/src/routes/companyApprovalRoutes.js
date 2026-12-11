import { Router } from 'express';
import {
  decideCompanyApproval,
  listCompanyApprovals,
} from '../controllers/companyApprovalController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer', 'admin'));
router.get('/', listCompanyApprovals);
router.patch('/:id', decideCompanyApproval);

export default router;
