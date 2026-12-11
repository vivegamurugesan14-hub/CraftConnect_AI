import { Router } from 'express';
import {
  createStructuredRequirement,
  getCustomerDashboard,
  getRequirementById,
  listMyRequirements,
} from '../controllers/requirementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireCompanyMembership } from '../middleware/roleMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import { structuredRequirementSchema } from '../validators/requirementValidator.js';

const router = Router();

router.use(protect, authorizeRoles('customer', 'admin'), requireCompanyMembership);
router.get('/dashboard', getCustomerDashboard);
router.post('/', validateSchema(structuredRequirementSchema), createStructuredRequirement);
router.get('/', listMyRequirements);
router.get('/:id', getRequirementById);

export default router;
