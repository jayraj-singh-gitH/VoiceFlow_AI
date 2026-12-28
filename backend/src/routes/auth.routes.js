import { Router } from 'express';
import { login, logout, me, register } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { loginRateLimiter, registerRateLimiter } from '../middleware/rateLimit.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { validateRequest } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

const router = Router();

router.post(
  '/register',
  registerRateLimiter,
  requireDatabase,
  validateRequest(registerSchema),
  register
);

router.post(
  '/login',
  loginRateLimiter,
  requireDatabase,
  validateRequest(loginSchema),
  login
);

router.post('/logout', logout);

router.get('/me', requireDatabase, authenticate, me);

export default router;
