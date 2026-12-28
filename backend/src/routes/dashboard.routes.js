import { Router } from 'express';
import { overview } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.get('/overview', overview);

export default router;
