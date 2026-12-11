import { Router } from 'express';
import { createHamper, getHamperById, updateHamper } from '../controllers/hamperController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireCompanyMembership } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('customer', 'admin'), requireCompanyMembership);
router.post('/', createHamper);
router.get('/:id', getHamperById);
router.put('/:id', updateHamper);

export default router;
