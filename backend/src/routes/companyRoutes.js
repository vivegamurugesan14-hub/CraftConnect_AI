import { Router } from 'express';
import {
  addCompanyMember,
  getCompanyMembers,
  getCompanyProfile,
  updateCompanyProfile,
} from '../controllers/companyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireCompanyMembership } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer', 'admin'), requireCompanyMembership);
router.get('/profile', getCompanyProfile);
router.put('/profile', updateCompanyProfile);
router.get('/members', getCompanyMembers);
router.post('/members', addCompanyMember);

export default router;
