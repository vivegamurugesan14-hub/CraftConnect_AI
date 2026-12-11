import { Router } from 'express';
import {
  analyzeRequirement,
  explainRecommendation,
  generateHampers,
  semanticProductSearch,
} from '../controllers/aiController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireCompanyMembership } from '../middleware/roleMiddleware.js';
import { aiLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import { naturalLanguageRequirementSchema } from '../validators/requirementValidator.js';

const router = Router();

router.post(
  '/analyze-requirement',
  protect,
  aiLimiter,
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  validateSchema(naturalLanguageRequirementSchema),
  analyzeRequirement
);
router.post(
  '/generate-hamper',
  protect,
  aiLimiter,
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  generateHampers
);
router.post('/search-products', optionalAuth, aiLimiter, semanticProductSearch);
router.post(
  '/explain-recommendation',
  protect,
  aiLimiter,
  authorizeRoles('customer', 'admin'),
  requireCompanyMembership,
  explainRecommendation
);

export default router;
