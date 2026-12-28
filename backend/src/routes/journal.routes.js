import { Router } from 'express';
import { create, getOne, list, remove, update } from '../controllers/journal.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { validateObjectIdParam, validateQuery, validateRequest } from '../middleware/validate.js';
import {
  createJournalSchema,
  listJournalQuerySchema,
  updateJournalSchema,
} from '../validators/journal.validator.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.post('/', validateRequest(createJournalSchema), create);
router.get('/', validateQuery(listJournalQuerySchema), list);
router.get('/:id', validateObjectIdParam('id'), getOne);
router.patch('/:id', validateObjectIdParam('id'), validateRequest(updateJournalSchema), update);
router.delete('/:id', validateObjectIdParam('id'), remove);

export default router;
