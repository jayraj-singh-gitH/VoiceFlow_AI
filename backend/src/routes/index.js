import { Router } from 'express';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import journalRoutes from './journal.routes.js';
import reminderRoutes from './reminder.routes.js';
import taskRoutes from './task.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);
router.use('/journal', journalRoutes);
router.use('/reminders', reminderRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
