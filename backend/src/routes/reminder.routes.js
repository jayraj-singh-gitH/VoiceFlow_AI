import { Router } from 'express';
import { create, getOne, list, remove, update } from '../controllers/reminder.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { validateObjectIdParam, validateQuery, validateRequest } from '../middleware/validate.js';
import {
  createReminderSchema,
  listRemindersQuerySchema,
  updateReminderSchema,
} from '../validators/reminder.validator.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.post('/', validateRequest(createReminderSchema), create);
router.get('/', validateQuery(listRemindersQuerySchema), list);
router.get('/:id', validateObjectIdParam('id'), getOne);
router.patch('/:id', validateObjectIdParam('id'), validateRequest(updateReminderSchema), update);
router.delete('/:id', validateObjectIdParam('id'), remove);

export default router;
