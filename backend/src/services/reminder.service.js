import mongoose from 'mongoose';
import { Reminder } from '../models/reminder.model.js';
import { Task } from '../models/task.model.js';
import { AppError } from '../utils/AppError.js';
import { getZonedDayBounds } from '../utils/dateRange.js';
import { escapeRegex } from '../utils/validation.js';

const toObjectId = (id) => new mongoose.Types.ObjectId(id);

const verifyOwnedTask = async (userId, relatedTaskId) => {
  if (!relatedTaskId) return null;
  const exists = await Task.exists({ _id: relatedTaskId, userId });
  if (!exists) {
    throw new AppError('Related task not found.', 404);
  }
  return relatedTaskId;
};

export const createReminder = async (userId, userTimezone, input) => {
  const verifiedTaskId = await verifyOwnedTask(userId, input.relatedTaskId || null);

  const reminder = await Reminder.create({
    userId,
    title: input.title,
    description: input.description ?? '',
    scheduledAt: new Date(input.scheduledAt),
    timezone: input.timezone || userTimezone || 'UTC',
    status: input.status ?? 'pending',
    relatedTaskId: verifiedTaskId,
  });

  await reminder.populate('relatedTaskId', 'title status');
  return reminder.toJSON();
};

export const listReminders = async (userId, userTimezone, query) => {
  const {
    view = 'all',
    status,
    date,
    search,
    sortOrder = 'asc',
    page = 1,
    limit = 20,
  } = query;

  const filter = { userId: toObjectId(userId) };
  const now = new Date();

  if (view === 'upcoming') {
    filter.status = 'pending';
    filter.scheduledAt = { $gte: now };
  } else if (view === 'overdue') {
    filter.status = 'pending';
    filter.scheduledAt = { $lt: now };
  } else if (view === 'completed') {
    filter.status = 'completed';
  } else if (view === 'dismissed') {
    filter.status = 'dismissed';
  }

  if (status) {
    filter.status = status;
  }

  if (date) {
    // Parse YYYY-MM-DD in the user's timezone to match the full local calendar day.
    const anchor = new Date(`${date}T12:00:00.000Z`);
    const { startOfDay, endOfDay } = getZonedDayBounds(userTimezone, anchor);
    filter.scheduledAt = { $gte: startOfDay, $lte: endOfDay };
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: safeRegex }, { description: safeRegex }];
  }

  const direction = sortOrder === 'desc' ? -1 : 1;
  const skip = (page - 1) * limit;

  const [reminders, total] = await Promise.all([
    Reminder.find(filter)
      .populate('relatedTaskId', 'title status')
      .sort({ scheduledAt: direction, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Reminder.countDocuments(filter),
  ]);

  return {
    reminders: reminders.map((doc) => doc.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getReminderById = async (userId, reminderId) => {
  const reminder = await Reminder.findOne({ _id: reminderId, userId }).populate(
    'relatedTaskId',
    'title status'
  );
  if (!reminder) {
    throw new AppError('Reminder not found.', 404);
  }
  return reminder.toJSON();
};

export const updateReminder = async (userId, _userTimezone, reminderId, input) => {
  const reminder = await Reminder.findOne({ _id: reminderId, userId });
  if (!reminder) {
    throw new AppError('Reminder not found.', 404);
  }

  if (input.title !== undefined) reminder.title = input.title;
  if (input.description !== undefined) reminder.description = input.description;
  if (input.scheduledAt !== undefined) reminder.scheduledAt = new Date(input.scheduledAt);
  if (input.timezone !== undefined) reminder.timezone = input.timezone;
  if (input.status !== undefined) reminder.status = input.status;

  if (input.relatedTaskId !== undefined) {
    reminder.relatedTaskId =
      input.relatedTaskId === null || input.relatedTaskId === ''
        ? null
        : await verifyOwnedTask(userId, input.relatedTaskId);
  }

  await reminder.save();
  await reminder.populate('relatedTaskId', 'title status');
  return reminder.toJSON();
};

export const deleteReminder = async (userId, reminderId) => {
  const deleted = await Reminder.findOneAndDelete({ _id: reminderId, userId });
  if (!deleted) {
    throw new AppError('Reminder not found.', 404);
  }
  return { id: deleted._id.toString() };
};
