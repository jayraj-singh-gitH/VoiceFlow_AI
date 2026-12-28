import mongoose from 'mongoose';

export const JOURNAL_MOODS = ['happy', 'productive', 'neutral', 'stressed', 'sad', 'grateful'];

const sanitizeJson = (_doc, ret) => {
  ret.id = ret._id.toString();
  ret.userId = ret.userId?.toString?.() ?? ret.userId;
  delete ret._id;
  delete ret.__v;
  return ret;
};

const normalizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const cleaned = [];
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const tag = raw.trim().toLowerCase();
    if (!tag || tag.length > 32 || seen.has(tag)) continue;
    seen.add(tag);
    cleaned.push(tag);
    if (cleaned.length >= 15) break;
  }
  return cleaned;
};

const journalEntrySchema = new mongoose.Schema(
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
    content: {
      type: String,
      required: [true, 'Content is required'],
      trim: true,
      minlength: [1, 'Content cannot be empty'],
      maxlength: [20000, 'Content must not exceed 20000 characters'],
    },
    mood: {
      type: String,
      enum: {
        values: JOURNAL_MOODS,
        message: 'Invalid mood value',
      },
      default: null,
    },
    tags: {
      type: [String],
      default: [],
      set: normalizeTags,
    },
    entryDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJson },
    toObject: { transform: sanitizeJson },
  }
);

journalEntrySchema.index({ userId: 1, entryDate: -1 });
journalEntrySchema.index({ userId: 1, mood: 1 });

export const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
