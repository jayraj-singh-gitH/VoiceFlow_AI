import mongoose from 'mongoose';

export const TASK_STATUSES = ['pending', 'in_progress', 'completed'];
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const DUE_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const sanitizeJson = (_doc, ret) => {
  ret.id = ret._id.toString();
  ret.userId = ret.userId?.toString?.() ?? ret.userId;
  delete ret._id;
  delete ret.__v;
  return ret;
};

const taskSchema = new mongoose.Schema(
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
      maxlength: [2000, 'Description must not exceed 2000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be pending, in_progress, or completed',
      },
      default: 'pending',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Priority must be low, medium, high, or urgent',
      },
      default: 'medium',
    },
    category: {
      type: String,
      trim: true,
      maxlength: [60, 'Category must not exceed 60 characters'],
      default: '',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    dueTime: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: (value) => value === null || value === '' || DUE_TIME_REGEX.test(value),
        message: 'Due time must be in HH:MM 24-hour format',
      },
    },
    completedAt: {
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

taskSchema.index({ userId: 1, status: 1, dueDate: 1 });
taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ userId: 1, category: 1 });

export const Task = mongoose.model('Task', taskSchema);
