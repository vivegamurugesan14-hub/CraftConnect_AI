import { Router } from 'express';
import {
  getMySupplierPerformance,
  getMySupplierProfile,
  getSupplierById,
  getSupplierDashboard,
  listSuppliers,
  updateMySupplierProfile,
} from '../controllers/supplierController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listSuppliers);
router.get('/dashboard', protect, authorizeRoles('supplier'), getSupplierDashboard);
router.get('/profile', protect, authorizeRoles('supplier'), getMySupplierProfile);
router.put('/profile', protect, authorizeRoles('supplier'), updateMySupplierProfile);
router.get('/performance', protect, authorizeRoles('supplier'), getMySupplierPerformance);
router.get('/:id', optionalAuth, getSupplierById);

export default router;
