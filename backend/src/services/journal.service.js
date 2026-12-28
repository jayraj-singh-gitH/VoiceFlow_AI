import mongoose from 'mongoose';
import { JournalEntry } from '../models/journalEntry.model.js';
import { AppError } from '../utils/AppError.js';
import { parseDateInput } from '../utils/dateRange.js';
import { escapeRegex } from '../utils/validation.js';

const toObjectId = (id) => new mongoose.Types.ObjectId(id);

export const createJournalEntry = async (userId, timezone, input) => {
  const entryDate = input.entryDate
    ? parseDateInput(input.entryDate, timezone) || new Date()
    : new Date();

  const entry = await JournalEntry.create({
    userId,
    title: input.title,
    content: input.content,
    mood: input.mood ?? null,
    tags: input.tags ?? [],
    entryDate,
  });

  return entry.toJSON();
};

export const listJournalEntries = async (userId, query) => {
  const { mood, tag, search, sortOrder = 'desc', page = 1, limit = 20 } = query;

  const filter = { userId: toObjectId(userId) };

  if (mood) {
    filter.mood = mood;
  }

  if (tag) {
    filter.tags = tag.trim().toLowerCase();
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: safeRegex }, { content: safeRegex }, { tags: safeRegex }];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;

  const [entries, total, tags] = await Promise.all([
    JournalEntry.find(filter)
      .sort({ entryDate: direction, createdAt: direction })
      .skip(skip)
      .limit(limit),
    JournalEntry.countDocuments(filter),
    JournalEntry.distinct('tags', { userId: toObjectId(userId) }),
  ]);

  return {
    entries: entries.map((doc) => doc.toJSON()),
    tags: tags.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getJournalEntryById = async (userId, entryId) => {
  const entry = await JournalEntry.findOne({ _id: entryId, userId });
  if (!entry) {
    throw new AppError('Journal entry not found.', 404);
  }
  return entry.toJSON();
};

export const updateJournalEntry = async (userId, timezone, entryId, input) => {
  const entry = await JournalEntry.findOne({ _id: entryId, userId });
  if (!entry) {
    throw new AppError('Journal entry not found.', 404);
  }

  if (input.title !== undefined) entry.title = input.title;
  if (input.content !== undefined) entry.content = input.content;
  if (input.mood !== undefined) entry.mood = input.mood;
  if (input.tags !== undefined) entry.tags = input.tags;
  if (input.entryDate !== undefined && input.entryDate !== '') {
    const parsed = parseDateInput(input.entryDate, timezone);
    if (parsed) entry.entryDate = parsed;
  }

  await entry.save();
  return entry.toJSON();
};

export const deleteJournalEntry = async (userId, entryId) => {
  const deleted = await JournalEntry.findOneAndDelete({ _id: entryId, userId });
  if (!deleted) {
    throw new AppError('Journal entry not found.', 404);
  }
  return { id: deleted._id.toString() };
};
