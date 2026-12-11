import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProductEvidence,
  listProducts,
  submitSustainabilityEvidence,
  updateProduct,
  uploadMedia,
} from '../controllers/productController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { authorizeRoles, requireVerifiedSupplier } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateSchema } from '../middleware/validateSchema.js';
import {
  createProductSchema,
  sustainabilityEvidenceSchema,
  updateProductSchema,
} from '../validators/productValidator.js';

const router = Router();

router.get('/', optionalAuth, listProducts);
router.post(
  '/upload',
  protect,
  authorizeRoles('supplier', 'admin'),
  upload.single('file'),
  uploadMedia
);
router.post(
  '/sustainability-evidence',
  protect,
  authorizeRoles('supplier'),
  validateSchema(sustainabilityEvidenceSchema),
  submitSustainabilityEvidence
);
router.get('/:id/sustainability-evidence', optionalAuth, listProductEvidence);
router.get('/:id', optionalAuth, getProductById);
router.post(
  '/',
  protect,
  authorizeRoles('supplier'),
  requireVerifiedSupplier,
  validateSchema(createProductSchema),
  createProduct
);
router.put(
  '/:id',
  protect,
  authorizeRoles('supplier', 'admin'),
  validateSchema(updateProductSchema),
  updateProduct
);
router.delete('/:id', protect, authorizeRoles('supplier', 'admin'), deleteProduct);

export default router;
