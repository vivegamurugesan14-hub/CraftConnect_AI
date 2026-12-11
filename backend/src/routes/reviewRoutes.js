import { Router } from 'express';
import {
  createReview,
  listProductReviews,
  listSupplierReviews,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import { createReviewSchema } from '../validators/orderValidator.js';

const router = Router();

router.get('/product/:productId', listProductReviews);
router.get('/supplier/:supplierId', listSupplierReviews);
router.post('/', protect, authorizeRoles('customer'), validateSchema(createReviewSchema), createReview);

export default router;
