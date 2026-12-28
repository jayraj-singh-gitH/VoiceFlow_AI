import mongoose from 'mongoose';
import { Task } from '../models/task.model.js';
import { AppError } from '../utils/AppError.js';
import { getZonedDayBounds, parseDateInput } from '../utils/dateRange.js';
import { escapeRegex } from '../utils/validation.js';

const toObjectId = (id) => new mongoose.Types.ObjectId(id);

const serializeTaskDoc = (doc) => ({
  id: doc._id.toString(),
  userId: doc.userId.toString(),
  title: doc.title,
  description: doc.description ?? '',
  status: doc.status,
  priority: doc.priority,
  category: doc.category ?? '',
  dueDate: doc.dueDate ?? null,
  dueTime: doc.dueTime ?? null,
  completedAt: doc.completedAt ?? null,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export const createTask = async (userId, timezone, input) => {
  const dueDate =
    input.dueDate !== undefined && input.dueDate !== null && input.dueDate !== ''
      ? parseDateInput(input.dueDate, timezone)
      : null;

  const task = await Task.create({
    userId,
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'pending',
    priority: input.priority ?? 'medium',
    category: input.category ?? '',
    dueDate,
    dueTime: input.dueTime ? input.dueTime : null,
    completedAt: input.status === 'completed' ? new Date() : null,
  });

  return task.toJSON();
};

export const listTasks = async (userId, timezone, query) => {
  const {
    view = 'all',
    status,
    priority,
    category,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = query;

  const filter = { userId: toObjectId(userId) };
  const { startOfDay, endOfDay } = getZonedDayBounds(timezone);

  if (view === 'today') {
    filter.dueDate = { $gte: startOfDay, $lte: endOfDay };
  } else if (view === 'upcoming') {
    filter.status = { $ne: 'completed' };
    filter.dueDate = { $gt: endOfDay };
  } else if (view === 'overdue') {
    filter.status = { $ne: 'completed' };
    filter.dueDate = { $ne: null, $lt: startOfDay };
  } else if (view === 'completed') {
    filter.status = 'completed';
  }

  if (status) {
    filter.status = status;
  }

  if (priority) {
    filter.priority = priority;
  }

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: safeRegex }, { description: safeRegex }];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;

  let tasks;
  let total;

  if (sortBy === 'priority') {
    const [result] = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          _priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'urgent'] }, then: 4 },
                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { _priorityRank: direction, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }, { $project: { _priorityRank: 0 } }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    tasks = (result?.items || []).map(serializeTaskDoc);
    total = result?.totalCount?.[0]?.count || 0;
  } else if (sortBy === 'dueDate') {
    const [result] = await Task.aggregate([
      { $match: filter },
      // Keep tasks without a dueDate at the bottom regardless of sort direction.
      { $addFields: { _hasDueDate: { $cond: [{ $ne: ['$dueDate', null] }, 0, 1] } } },
      { $sort: { _hasDueDate: 1, dueDate: direction, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }, { $project: { _hasDueDate: 0 } }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    tasks = (result?.items || []).map(serializeTaskDoc);
    total = result?.totalCount?.[0]?.count || 0;
  } else {
    const [docs, count] = await Promise.all([
      Task.find(filter).sort({ createdAt: direction }).skip(skip).limit(limit),
      Task.countDocuments(filter),
    ]);
    tasks = docs.map((doc) => doc.toJSON());
    total = count;
  }

  // Return distinct categories belonging to this user for the filter dropdown.
  const categories = await Task.distinct('category', {
    userId: toObjectId(userId),
    category: { $ne: '' },
  });

  return {
    tasks,
    categories: categories.sort((a, b) => a.localeCompare(b)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getTaskById = async (userId, taskId) => {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }
  return task.toJSON();
};

export const updateTask = async (userId, timezone, taskId, input) => {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  if (input.title !== undefined) task.title = input.title;
  if (input.description !== undefined) task.description = input.description;
  if (input.priority !== undefined) task.priority = input.priority;
  if (input.category !== undefined) task.category = input.category;

  if (input.dueDate !== undefined) {
    task.dueDate =
      input.dueDate === null || input.dueDate === ''
        ? null
        : parseDateInput(input.dueDate, timezone);
  }

  if (input.dueTime !== undefined) {
    task.dueTime = input.dueTime === '' ? null : input.dueTime;
  }

  if (input.status !== undefined && input.status !== task.status) {
    task.status = input.status;
    task.completedAt = input.status === 'completed' ? new Date() : null;
  }

  await task.save();
  return task.toJSON();
};

export const updateTaskStatus = async (userId, taskId, status) => {
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  task.status = status;
  task.completedAt = status === 'completed' ? task.completedAt || new Date() : null;

  await task.save();
  return task.toJSON();
};

export const deleteTask = async (userId, taskId) => {
  const deleted = await Task.findOneAndDelete({ _id: taskId, userId });
  if (!deleted) {
    throw new AppError('Task not found.', 404);
  }
  return { id: deleted._id.toString() };
};
