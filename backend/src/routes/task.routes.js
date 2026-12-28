import { Router } from 'express';
import {
  create,
  getOne,
  list,
  remove,
  update,
  updateStatus,
} from '../controllers/task.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { validateObjectIdParam, validateQuery, validateRequest } from '../middleware/validate.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/task.validator.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.post('/', validateRequest(createTaskSchema), create);
router.get('/', validateQuery(listTasksQuerySchema), list);
router.get('/:id', validateObjectIdParam('id'), getOne);
router.patch('/:id/status', validateObjectIdParam('id'), validateRequest(updateTaskStatusSchema), updateStatus);
router.patch('/:id', validateObjectIdParam('id'), validateRequest(updateTaskSchema), update);
router.delete('/:id', validateObjectIdParam('id'), remove);

export default router;
