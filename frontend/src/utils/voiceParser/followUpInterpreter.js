import { VOICE_INTENTS } from './intentClassifier.js';

export const FOLLOW_UP_TYPES = {
  SELECT_INTENT: 'select_intent',
  CONFIRM: 'confirm',
  CANCEL: 'cancel',
  NEW_COMMAND: 'new_command',
  EMPTY: 'empty',
};

const normalizeFollowUp = (rawText) => {
  if (typeof rawText !== 'string') return '';
  return rawText
    .trim()
    .replace(/[“”"'‘’]/g, '')
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^please\s+/i, '')
    .replace(/\s+please$/i, '')
    .replace(/\bdont\b/gi, "don't")
    .trim();
};

// Strict anchored patterns so unrelated speech (e.g. "Confirm meeting with Rahul"
// or "Add a task to study Python") is never misread as a follow-up control command.
const CONFIRM_PATTERNS = [
  /^(?:ok(?:ay)?|yes|yeah|yep|sure)?[\s,]*(?:confirm\s*(?:and|&)\s*save|confirm\s+it|confirm\s+this|confirm)$/i,
  /^(?:ok(?:ay)?|yes|yeah|yep|sure)?[\s,]*(?:save\s+it|save\s+this|save\s+now|save\s+record|save)$/i,
  /^(?:yes|yeah|yep|sure)[\s,]*(?:create\s+it|add\s+it|do\s+it|save\s+it|go\s+ahead)$/i,
  /^(?:go\s+ahead(?:\s+and\s+save(?:\s+it)?)?|looks\s+good(?:[\s,]+save\s+it)?|approve(?:\s+and\s+save)?)$/i,
];

const CANCEL_PATTERNS = [
  /^(?:cancel(?:\s+(?:it|this|that|command|now))?|discard(?:\s+(?:it|this|that|command))?|never\s*mind|abort(?:\s+(?:it|this))?|don't\s+save(?:\s+(?:it|this))?|do\s+not\s+save(?:\s+(?:it|this))?|no[\s,]+cancel|skip(?:\s+(?:it|this))?)$/i,
];

const INTENT_SELECT_PATTERNS = [
  {
    intent: VOICE_INTENTS.CREATE_TASK,
    patterns: [
      /^(?:add|create|set|save|make|change|switch|convert|turn|put)\s+(?:this|it|that)?\s*(?:as|to|into)?\s*(?:a|an|my)?\s*(?:new\s+)?tasks?$/i,
      /^(?:add|put|save)\s+(?:this|it|that)?\s*(?:to|in|into|on)\s+(?:my\s+)?(?:tasks?|to-?\s*do(?:\s+list)?|task\s+list)$/i,
      /^(?:as\s+a\s+)?task$/i,
    ],
  },
  {
    intent: VOICE_INTENTS.CREATE_REMINDER,
    patterns: [
      /^(?:add|create|set|save|make|change|switch|convert|turn)\s+(?:this|it|that)?\s*(?:as|to|into)?\s*(?:a|an)?\s*(?:new\s+)?reminders?$/i,
      /^remind\s+me\s+(?:about|of)\s+(?:this|it|that)$/i,
      /^(?:add|put|save)\s+(?:this|it|that)?\s*(?:to|in|into)\s+(?:my\s+)?reminders?$/i,
      /^(?:as\s+a\s+)?reminder$/i,
    ],
  },
  {
    intent: VOICE_INTENTS.CREATE_JOURNAL_ENTRY,
    patterns: [
      /^(?:add|write|save|log|record|put)\s+(?:this|it|that)?\s*(?:to|in|into|as)\s+(?:my\s+)?(?:a\s+)?journal(?:\s+entry)?$/i,
      /^(?:create|add|save|make|record|change|switch|convert|turn)\s+(?:this|it|that)?\s*(?:as|to|into)?\s*(?:a|an|my)?\s*(?:new\s+)?journal(?:\s+entry)?$/i,
      /^(?:as\s+a\s+)?journal(?:\s+entry)?$/i,
    ],
  },
];

export function parseFollowUpCommand(rawText) {
  const originalText = typeof rawText === 'string' ? rawText.trim() : '';
  const normalized = normalizeFollowUp(originalText);

  if (!normalized) {
    return { type: FOLLOW_UP_TYPES.EMPTY, originalText };
  }

  // 1. Check cancellation first so "no, cancel" / "don't save" always wins safely.
  if (CANCEL_PATTERNS.some((regex) => regex.test(normalized))) {
    return {
      type: FOLLOW_UP_TYPES.CANCEL,
      originalText,
      label: 'Cancel',
    };
  }

  // 2. Check explicit intent selection commands ("Add task", "Make it a reminder", "Add to journal").
  for (const group of INTENT_SELECT_PATTERNS) {
    if (group.patterns.some((regex) => regex.test(normalized))) {
      return {
        type: FOLLOW_UP_TYPES.SELECT_INTENT,
        intent: group.intent,
        originalText,
      };
    }
  }

  // 3. Check explicit confirmation phrases ("Confirm and save", "Save it", "Yes, create it", "Go ahead").
  if (CONFIRM_PATTERNS.some((regex) => regex.test(normalized))) {
    return {
      type: FOLLOW_UP_TYPES.CONFIRM,
      originalText,
      label: 'Confirm & save',
    };
  }

  // 4. Otherwise treat as a brand-new command description.
  return {
    type: FOLLOW_UP_TYPES.NEW_COMMAND,
    originalText,
  };
}
