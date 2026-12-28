import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/task.model.js';

const DUE_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const dueDateField = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (value) => {
      if (value === undefined || value === null || value === '') return true;
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [y, m, d] = value.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
      }
      return !Number.isNaN(new Date(value).getTime());
    },
    { message: 'Please provide a valid due date' }
  );

const dueTimeField = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (value) => value === undefined || value === null || value === '' || DUE_TIME_REGEX.test(value),
    { message: 'Due time must be in HH:MM 24-hour format' }
  );

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must not exceed 150 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must not exceed 2000 characters')
    .optional()
    .default(''),
  status: z.enum(TASK_STATUSES).optional().default('pending'),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  category: z
    .string()
    .trim()
    .max(60, 'Category must not exceed 60 characters')
    .optional()
    .default(''),
  dueDate: dueDateField,
  dueTime: dueTimeField,
});

export const updateTaskSchema = z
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
      .max(2000, 'Description must not exceed 2000 characters')
      .optional(),
    status: z.enum(TASK_STATUSES).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    category: z.string().trim().max(60, 'Category must not exceed 60 characters').optional(),
    dueDate: dueDateField,
    dueTime: dueTimeField,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES, {
    required_error: 'Status is required',
    invalid_type_error: 'Status must be pending, in_progress, or completed',
  }),
});

export const listTasksQuerySchema = z.object({
  view: z.enum(['all', 'today', 'upcoming', 'overdue', 'completed']).optional().default('all'),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
