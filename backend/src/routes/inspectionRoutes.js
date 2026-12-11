import { Router } from 'express';
import { createInspection, getInspectionsByOrder } from '../controllers/inspectionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import { createInspectionSchema } from '../validators/orderValidator.js';

const router = Router();

router.use(protect);
router.post('/', authorizeRoles('customer', 'admin'), validateSchema(createInspectionSchema), createInspection);
router.get('/:orderId', getInspectionsByOrder);

export default router;
