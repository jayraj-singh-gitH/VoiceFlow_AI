// Intent classification for flexible, conversational commands.

export const VOICE_INTENTS = {
  CREATE_TASK: 'create_task',
  CREATE_REMINDER: 'create_reminder',
  CREATE_JOURNAL_ENTRY: 'create_journal_entry',
  UNKNOWN: 'unknown',
};

export const INTENT_LABELS = {
  [VOICE_INTENTS.CREATE_TASK]: 'Create task',
  [VOICE_INTENTS.CREATE_REMINDER]: 'Create reminder',
  [VOICE_INTENTS.CREATE_JOURNAL_ENTRY]: 'Create journal entry',
  [VOICE_INTENTS.UNKNOWN]: 'Unclear command',
};

// Questions or conversational filler that should NOT be forced into tasks.
const NON_COMMAND_PATTERNS = [
  /^(?:what|who|where|when|why|how|which|is|are|can|could|do|does|did)\b.*\?$/i,
  /^(?:what|who|where|when|why|how)\s+(?:is|are|was|were|time|date|weather)\b/i,
  /^(?:hi|hello|hey|good\s+(?:morning|afternoon|evening)|thanks|thank\s+you|ok|okay|hmm|test|testing)$/i,
];

const REMINDER_PATTERNS = [
  /^(?:please\s+)?remind\s+me\s+(?:to|about|of|that)?\s*(.+)$/i,
  /^(?:please\s+)?don't\s+let\s+me\s+forget\s+(?:to|about)?\s*(.+)$/i,
  /^(?:please\s+)?do\s+not\s+(?:let\s+me\s+)?forget\s+(?:to|about)?\s*(.+)$/i,
  /^(?:please\s+)?don't\s+forget\s+(?:to|about)?\s*(.+)$/i,
  /^(?:please\s+)?make\s+sure\s+(?:i\s+remember|to\s+remind\s+me)\s+(?:to|about)?\s*(.+)$/i,
  /^(?:please\s+)?(?:i\s+need|set|create|add|schedule)\s+(?:a\s+|an\s+)?reminder\s+(?:to|for|about|:)\s*(.+)$/i,
  /^(?:please\s+)?(?:ping|alert|notify)\s+me\s+(?:to|about)\s+(.+)$/i,
  /^reminder\s*(?:to|for|about|:)\s*(.+)$/i,
];

const JOURNAL_EXPLICIT_PATTERNS = [
  /^(?:please\s+)?(?:write|create|add|start|record|make)\s+(?:a\s+|an\s+|new\s+)?journal(?:\s+entry)?\s*(?:about|on|for|saying|that|:)?\s*(.+)$/i,
  /^(?:please\s+)?(?:log|note|save)\s+(?:in|to)\s+(?:my\s+)?journal\s*(?:about|that|:)?\s*(.+)$/i,
  /^(?:new\s+)?journal(?:\s+entry)?\s*(?:about|on|for|:)\s*(.+)$/i,
  /^(?:please\s+)?write\s+down\s+(?:that\s+)?(.+)$/i,
  /^(?:diary|reflection)\s*:\s*(.+)$/i,
];

const JOURNAL_REFLECTION_SIGNALS = [
  /\btoday\s+was\s+(?:a\s+)?(?:great|good|productive|busy|tough|bad|hard|amazing|long|stressful|calm|awesome|wonderful|normal|slow)\b/i,
  /\b(?:my\s+)?day\s+was\s+(?:great|good|productive|busy|tough|bad|hard|amazing|long|stressful|calm)\b/i,
  /\b(?:i\s+had|had)\s+a\s+(?:great|good|productive|busy|tough|bad|hard|amazing)\s+day\b/i,
  /\b(?:i'm|i\s+am)\s+feeling\b/i,
  /\bi\s+felt\b/i,
  /\bi\s+learned\b/i,
  /\bi\s+realized\b/i,
  /\bi\s+made\s+(?:good|great|solid)?\s*progress\b/i,
  /\bi\s+completed\s+(?:my|two|three|\d+|all|the)\b/i,
  /\bi\s+finished\s+(?:my|two|three|\d+|all|the)\b/i,
  /\bgrateful\s+for\b/i,
];

const TASK_EXPLICIT_PATTERNS = [
  /^(?:please\s+)?(?:create|add|make|new)\s+(?:a\s+|an\s+)?(?:new\s+)?task\s*(?:to|for|called|named|titled|:)?\s*(.+)$/i,
  /^(?:please\s+)?add\s+(.+?)\s+to\s+(?:my\s+)?(?:schedule|tasks?|to-?do(?:\s+list)?|calendar)(?:\s+(?:for|on|at|by)\s+.+)?$/i,
  /^(?:please\s+)?add\s+(?:this\s+)?to\s+(?:my\s+)?(?:tasks?|to-?do(?:\s+list)?)\s*(?::|to)?\s*(.+)$/i,
  /^(?:please\s+)?(?:put|schedule)\s+(.+)$/i,
  /^task\s*(?::|to)\s*(.+)$/i,
];

// Flexible conversational task cues (may appear AFTER a leading date/time like "Tomorrow morning I have to...").
const TASK_CONVERSATIONAL_SIGNALS = [
  /\b(?:i\s+have\s+to|have\s+to|i\s+need\s+to|need\s+to|i\s+should|should|i\s+must|must|i\s+want\s+to|i\s+plan\s+to|planning\s+to|i\s+gotta|gotta|got\s+to)\b/i,
  /\b(?:i\s+have|have)\s+(?:a|an)\s+(?:meeting|call|appointment|interview|exam|examination|test|presentation|class|lecture|session|deadline|submission)\b/i,
];

const ACTIVITY_VERBS =
  /^(?:study|revise|practice|practise|finish|complete|submit|prepare|attend|call|meet|buy|shop|clean|pay|send|write|read|book|schedule|build|fix|review|update|deploy|go\s+to|gym|workout|exercise|run|jog|email)\b/i;

export const classifyIntent = (body, { hasDateOrTime = false } = {}) => {
  const text = (body || '').trim();
  if (!text) {
    return { intent: VOICE_INTENTS.UNKNOWN, matchType: 'empty', extractedBody: '' };
  }

  // Reject clear questions / greetings so we don't invent bogus tasks.
  if (NON_COMMAND_PATTERNS.some((re) => re.test(text))) {
    return { intent: VOICE_INTENTS.UNKNOWN, matchType: 'non_command', extractedBody: text };
  }

  // 1. Reminder patterns
  for (const pattern of REMINDER_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        intent: VOICE_INTENTS.CREATE_REMINDER,
        matchType: 'explicit',
        extractedBody: match[1].trim(),
      };
    }
  }

  // 2. Explicit journal patterns
  for (const pattern of JOURNAL_EXPLICIT_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        intent: VOICE_INTENTS.CREATE_JOURNAL_ENTRY,
        matchType: 'explicit',
        extractedBody: match[1].trim(),
      };
    }
  }

  // 3. Explicit task patterns (note special "add X to my schedule for Y" preserves tail date phrase)
  for (const pattern of TASK_EXPLICIT_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const cleanedForSchedule = text
        .replace(/^(?:please\s+)?add\s+/i, '')
        .replace(/\s+to\s+(?:my\s+)?(?:schedule|tasks?|to-?do(?:\s+list)?|calendar)\b/i, ' ')
        .trim();
      const useScheduleBody = /\bto\s+(?:my\s+)?(?:schedule|tasks?|to-?do(?:\s+list)?|calendar)\b/i.test(text);
      return {
        intent: VOICE_INTENTS.CREATE_TASK,
        matchType: 'explicit',
        extractedBody: useScheduleBody ? cleanedForSchedule : match[1].trim(),
      };
    }
  }

  // 4. Conversational journal reflection ("Today was productive. I completed...")
  if (JOURNAL_REFLECTION_SIGNALS.some((re) => re.test(text))) {
    return {
      intent: VOICE_INTENTS.CREATE_JOURNAL_ENTRY,
      matchType: 'inferred',
      extractedBody: text,
    };
  }

  // 5. Conversational task expression ("Tomorrow morning I have to study Python")
  if (TASK_CONVERSATIONAL_SIGNALS.some((re) => re.test(text))) {
    return {
      intent: VOICE_INTENTS.CREATE_TASK,
      matchType: 'inferred',
      extractedBody: text,
    };
  }

  // 6. Fallback heuristic: recognizable activity verb or action with date/time
  const startsWithActivity = ACTIVITY_VERBS.test(text);
  const words = text.split(/\s+/).filter(Boolean);
  if (startsWithActivity || (hasDateOrTime && words.length >= 2 && words.length <= 12)) {
    return {
      intent: VOICE_INTENTS.CREATE_TASK,
      matchType: 'fallback_inferred',
      extractedBody: text,
    };
  }

  return {
    intent: VOICE_INTENTS.UNKNOWN,
    matchType: 'ambiguous',
    extractedBody: text,
  };
};
