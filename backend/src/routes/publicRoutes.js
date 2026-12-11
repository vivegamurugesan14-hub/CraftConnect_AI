import { Router } from 'express';
import { getPublicStats } from '../controllers/publicController.js';

const router = Router();

router.get('/overview', getPublicStats);

export default router;
