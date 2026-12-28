import { z } from 'zod';
import { JOURNAL_MOODS } from '../models/journalEntry.model.js';

const entryDateField = z
  .string()
  .trim()
  .optional()
  .refine(
    (value) => {
      if (!value) return true;
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [y, m, d] = value.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
      }
      return !Number.isNaN(new Date(value).getTime());
    },
    { message: 'Please provide a valid entry date' }
  );

const tagsField = z
  .array(z.string().trim().min(1, 'Tag cannot be empty').max(32, 'Tag must not exceed 32 characters'))
  .max(15, 'Maximum 15 tags allowed');

export const createJournalSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must not exceed 150 characters'),
  content: z
    .string({ required_error: 'Content is required' })
    .trim()
    .min(1, 'Content cannot be empty')
    .max(20000, 'Content must not exceed 20000 characters'),
  mood: z.union([z.enum(JOURNAL_MOODS), z.null()]).optional().default(null),
  tags: tagsField.optional().default([]),
  entryDate: entryDateField,
});

export const updateJournalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must not exceed 150 characters')
      .optional(),
    content: z
      .string()
      .trim()
      .min(1, 'Content cannot be empty')
      .max(20000, 'Content must not exceed 20000 characters')
      .optional(),
    mood: z.union([z.enum(JOURNAL_MOODS), z.null()]).optional(),
    tags: tagsField.optional(),
    entryDate: entryDateField,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listJournalQuerySchema = z.object({
  mood: z.enum(JOURNAL_MOODS).optional(),
  tag: z.string().trim().max(32).optional(),
  search: z.string().trim().max(100).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
