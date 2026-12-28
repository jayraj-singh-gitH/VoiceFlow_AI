import mongoose from 'mongoose';
import { isValidTimezone } from '../utils/validation.js';

export const REMINDER_STATUSES = ['pending', 'completed', 'dismissed'];

const sanitizeJson = (_doc, ret) => {
  ret.id = ret._id.toString();
  ret.userId = ret.userId?.toString?.() ?? ret.userId;
  if (
    ret.relatedTaskId &&
    typeof ret.relatedTaskId === 'object' &&
    (ret.relatedTaskId._id || ret.relatedTaskId.id) &&
    ret.relatedTaskId.title !== undefined
  ) {
    const taskIdStr = (ret.relatedTaskId._id ?? ret.relatedTaskId.id).toString();
    ret.relatedTask = {
      id: taskIdStr,
      title: ret.relatedTaskId.title,
      status: ret.relatedTaskId.status,
    };
    ret.relatedTaskId = taskIdStr;
  } else if (ret.relatedTaskId) {
    ret.relatedTaskId = ret.relatedTaskId.toString();
  }
  delete ret._id;
  delete ret.__v;
  return ret;
};

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title must not exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must not exceed 1000 characters'],
      default: '',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Scheduled date and time is required'],
      index: true,
    },
    timezone: {
      type: String,
      required: [true, 'Timezone is required'],
      trim: true,
      validate: {
        validator: isValidTimezone,
        message: 'Please provide a valid IANA timezone',
      },
    },
    status: {
      type: String,
      enum: {
        values: REMINDER_STATUSES,
        message: 'Status must be pending, completed, or dismissed',
      },
      default: 'pending',
      index: true,
    },
    relatedTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    notificationSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJson },
    toObject: { transform: sanitizeJson },
  }
);

reminderSchema.index({ userId: 1, status: 1, scheduledAt: 1 });

export const Reminder = mongoose.model('Reminder', reminderSchema);
