import { z } from 'zod';
import { REMINDER_STATUSES } from '../models/reminder.model.js';
import { isValidObjectId, isValidTimezone } from '../utils/validation.js';

const scheduledAtField = z
  .string({ required_error: 'Scheduled date and time is required' })
  .trim()
  .min(1, 'Scheduled date and time is required')
  .refine((value) => !Number.isNaN(new Date(value).getTime()), {
    message: 'Please provide a valid scheduled date and time',
  });

const relatedTaskIdField = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (value) => value === undefined || value === null || value === '' || isValidObjectId(value),
    { message: 'Invalid relatedTaskId format' }
  );

export const createReminderSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must not exceed 150 characters'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .default(''),
  scheduledAt: scheduledAtField,
  timezone: z
    .string()
    .trim()
    .refine(isValidTimezone, 'Please provide a valid IANA timezone')
    .optional(),
  status: z.enum(REMINDER_STATUSES).optional().default('pending'),
  relatedTaskId: relatedTaskIdField,
});

export const updateReminderSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must not exceed 150 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters')
      .optional(),
    scheduledAt: scheduledAtField.optional(),
    timezone: z
      .string()
      .trim()
      .refine(isValidTimezone, 'Please provide a valid IANA timezone')
      .optional(),
    status: z.enum(REMINDER_STATUSES).optional(),
    relatedTaskId: relatedTaskIdField,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listRemindersQuerySchema = z.object({
  view: z.enum(['all', 'upcoming', 'overdue', 'completed', 'dismissed']).optional().default('all'),
  status: z.enum(REMINDER_STATUSES).optional(),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date filter must be YYYY-MM-DD')
    .optional(),
  search: z.string().trim().max(100).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
