import { Router } from 'express';
import { checkAvailability, getCapacity, updateCapacity } from '../controllers/capacityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);
router.get('/availability', checkAvailability);
router.get('/', authorizeRoles('supplier', 'admin'), getCapacity);
router.put('/', authorizeRoles('supplier'), updateCapacity);

export default router;
