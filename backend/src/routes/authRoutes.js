import { Router } from 'express';
import {
  getMe,
  login,
  logout,
  registerCustomer,
  registerSupplier,
  updatePreferences,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import {
  loginSchema,
  registerCustomerSchema,
  registerSupplierSchema,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', authLimiter, validateSchema(registerCustomerSchema), registerCustomer);
router.post('/register/customer', authLimiter, validateSchema(registerCustomerSchema), registerCustomer);
router.post('/register/supplier', authLimiter, validateSchema(registerSupplierSchema), registerSupplier);
router.post('/login', authLimiter, validateSchema(loginSchema), login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/preferences', protect, updatePreferences);

export default router;
