import { createJournalEntry } from './journal.service.js';
import { createReminder } from './reminder.service.js';
import { createTask } from './task.service.js';
import {
  parseVoiceCommand,
  VOICE_INTENTS,
  zonedDateTimeToIso,
} from '../utils/voiceIntentParser.js';

// Modular boundary: replace this body with a backend LLM endpoint (e.g. POST /api/ai/interpret)
// in a future phase without rewriting VoiceAssistantPage or IntentReview.
export async function interpretVoiceCommand(transcript, { timezone = 'UTC', referenceDate } = {}) {
  return parseVoiceCommand(transcript, { timezone, referenceDate });
}

export function validateInterpretedFields(intent, fields) {
  const errors = {};
  const title = (fields?.title || '').trim();

  if (title.length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  } else if (title.length > 150) {
    errors.title = 'Title must not exceed 150 characters.';
  }

  if (intent === VOICE_INTENTS.CREATE_TASK) {
    if (fields.dueTime && !/^([01]\d|2[0-3]):([0-5]\d)$/.test(fields.dueTime)) {
      errors.dueTime = 'Due time must be in HH:MM format.';
    }
  } else if (intent === VOICE_INTENTS.CREATE_REMINDER) {
    if (!fields.scheduledDate) {
      errors.scheduledDate = 'Please select a date for this reminder.';
    }
    if (!fields.scheduledTime) {
      errors.scheduledTime = 'Please select a time for this reminder.';
    }
    if (fields.scheduledDate && fields.scheduledTime) {
      const iso = zonedDateTimeToIso(fields.scheduledDate, fields.scheduledTime, fields.timezone);
      if (!iso) {
        errors.scheduledDate = 'Please provide a valid date and time.';
      }
    }
  } else if (intent === VOICE_INTENTS.CREATE_JOURNAL_ENTRY) {
    if (!(fields.content || '').trim()) {
      errors.content = 'Journal content cannot be empty.';
    }
  } else {
    errors.intent = 'Please choose whether to save this as a task, reminder, or journal entry.';
  }

  return errors;
}

export async function saveInterpretedRecord(intent, fields, timezone = 'UTC') {
  const validationErrors = validateInterpretedFields(intent, { ...fields, timezone });
  if (Object.keys(validationErrors).length > 0) {
    const error = new Error(Object.values(validationErrors)[0]);
    error.fieldErrors = validationErrors;
    throw error;
  }

  const title = fields.title.trim();

  if (intent === VOICE_INTENTS.CREATE_TASK) {
    const task = await createTask({
      title,
      description: (fields.description || '').trim(),
      priority: fields.priority || 'medium',
      status: fields.status || 'pending',
      category: (fields.category || '').trim(),
      dueDate: fields.dueDate || null,
      dueTime: fields.dueTime || null,
    });
    return {
      intent,
      record: task,
      destination: '/app/tasks',
      destinationLabel: 'View in Tasks',
    };
  }

  if (intent === VOICE_INTENTS.CREATE_REMINDER) {
    const scheduledAt = zonedDateTimeToIso(
      fields.scheduledDate,
      fields.scheduledTime,
      fields.timezone || timezone
    );
    const reminder = await createReminder({
      title,
      description: (fields.description || '').trim(),
      scheduledAt,
      timezone: fields.timezone || timezone,
      status: 'pending',
    });
    return {
      intent,
      record: reminder,
      destination: '/app/reminders',
      destinationLabel: 'View in Reminders',
    };
  }

  if (intent === VOICE_INTENTS.CREATE_JOURNAL_ENTRY) {
    const tags = (fields.tagsText || '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 15);

    const entry = await createJournalEntry({
      title,
      content: fields.content.trim(),
      mood: fields.mood || null,
      tags,
      entryDate: fields.entryDate || undefined,
    });
    return {
      intent,
      record: entry,
      destination: '/app/journal',
      destinationLabel: 'View in Journal',
    };
  }

  throw new Error('Unsupported command type.');
}
