import mongoose from 'mongoose';
import { JournalEntry } from '../models/journalEntry.model.js';
import { Reminder } from '../models/reminder.model.js';
import { Task } from '../models/task.model.js';
import { getZonedDayBounds } from '../utils/dateRange.js';

const toObjectId = (id) => new mongoose.Types.ObjectId(id);

export const getDashboardOverview = async (userId, timezone = 'UTC', referenceDate = new Date()) => {
  const ownerId = toObjectId(userId);
  const { startOfDay, endOfDay, dateKey, timezone: resolvedTimezone } = getZonedDayBounds(
    timezone,
    referenceDate
  );

  const [
    taskAgg,
    todaysTasksDocs,
    upcomingRemindersDocs,
    upcomingRemindersCount,
    overdueRemindersCount,
    recentJournalDocs,
    totalJournalEntries,
  ] = await Promise.all([
      Task.aggregate([
        { $match: { userId: ownerId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            inProgress: {
              $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            overdue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$status', 'completed'] },
                      { $ne: ['$dueDate', null] },
                      { $lt: ['$dueDate', startOfDay] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            dueToday: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$dueDate', null] },
                      { $gte: ['$dueDate', startOfDay] },
                      { $lte: ['$dueDate', endOfDay] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Task.find({
        userId: ownerId,
        dueDate: { $gte: startOfDay, $lte: endOfDay },
      })
        .sort({ status: 1, dueTime: 1, createdAt: -1 })
        .limit(8),
      Reminder.find({
        userId: ownerId,
        status: 'pending',
        scheduledAt: { $gte: referenceDate },
      })
        .populate('relatedTaskId', 'title status')
        .sort({ scheduledAt: 1 })
        .limit(6),
      Reminder.countDocuments({
        userId: ownerId,
        status: 'pending',
        scheduledAt: { $gte: referenceDate },
      }),
      Reminder.countDocuments({
        userId: ownerId,
        status: 'pending',
        scheduledAt: { $lt: referenceDate },
      }),
      JournalEntry.find({ userId: ownerId })
        .sort({ entryDate: -1, createdAt: -1 })
        .limit(5),
      JournalEntry.countDocuments({ userId: ownerId }),
    ]);

  const rawStats = taskAgg[0] || {};
  const taskStats = {
    total: rawStats.total || 0,
    completed: rawStats.completed || 0,
    inProgress: rawStats.inProgress || 0,
    pending: (rawStats.pending || 0) + (rawStats.inProgress || 0),
    notStarted: rawStats.pending || 0,
    overdue: rawStats.overdue || 0,
    dueToday: rawStats.dueToday || 0,
  };

  return {
    dateKey,
    timezone: resolvedTimezone,
    stats: {
      tasks: taskStats,
      journalEntries: totalJournalEntries,
      overdueReminders: overdueRemindersCount,
      upcomingReminders: upcomingRemindersCount,
    },
    todaysTasks: todaysTasksDocs.map((doc) => doc.toJSON()),
    upcomingReminders: upcomingRemindersDocs.map((doc) => doc.toJSON()),
    recentJournalEntries: recentJournalDocs.map((doc) => doc.toJSON()),
  };
};
