import { toDateKeyInTz } from '../date.js';
import {
  extractDateInfo,
  extractDurationInfo,
  extractTimeInfo,
  safeTimezone,
  zonedDateTimeToIso,
} from './dateTimeParser.js';
import { classifyIntent, INTENT_LABELS, VOICE_INTENTS } from './intentClassifier.js';
import { inferCategory, inferPriority } from './metadataInference.js';
import {
  cleanExtractedTitle,
  formatSentenceStart,
  formatTitleCase,
  normalizeTranscript,
} from './normalizer.js';

export { VOICE_INTENTS, INTENT_LABELS, zonedDateTimeToIso };

const removeMatchedSpans = (text, spans) => {
  let result = text;
  for (const span of spans) {
    if (span) {
      result = result.replace(span, ' ');
    }
  }
  return result.replace(/\s+/g, ' ').trim();
};

const stripTaskLeadIns = (text) => {
  let result = text.trim();
  let prev;
  do {
    prev = result;
    result = result
      .replace(/^(?:please\s+|so\s+|also\s+|okay\s+|well\s+)/i, '')
      .replace(/^(?:i\s+need\s+to|need\s+to|i\s+have\s+to|have\s+to|i\s+should|should|i\s+must|must|i\s+want\s+to\s+spend|i\s+want\s+to|want\s+to|i\s+plan\s+to|planning\s+to|i\s+gotta|gotta|got\s+to)\s+/i, '')
      .replace(/^(?:i\s+have|have)\s+(?:a|an)\s+/i, '')
      .replace(/^(?:schedule|plan|book)\s+(?:a\s+|an\s+)?/i, '')
      .replace(/\b(?:spend\s+\S+\s+(?:hours?|hrs?|minutes?|mins?)\s+)/i, '')
      .replace(/^(?:to|for|that|about)\s+/i, '')
      .trim();
  } while (result !== prev);

  // Clean minor possessive noise at start like "complete my project report" -> "complete project report"
  return result.replace(/^([a-z]+)\s+my\s+/i, '$1 ').replace(/^my\s+/i, '');
};

const deriveJournalTitle = (rawBody, originalText) => {
  const firstSentence = (rawBody || originalText).split(/[.!?]/)[0].trim();
  const stripped = firstSentence
    .replace(/^(?:today\s+was\s+(?:a\s+|an\s+)?)/i, '')
    .replace(/^(?:my\s+day\s+was\s+)/i, '')
    .replace(/^(?:i\s+had\s+(?:a\s+|an\s+)?)/i, '')
    .replace(/^(?:that\s+)?(?:i'm|i\s+am)\s+feeling\s+/i, 'Feeling ')
    .replace(/^(?:that\s+)?i\s+felt\s+/i, 'Felt ')
    .replace(/^(?:that\s+)?i\s+learned\s+(?:something\s+(?:interesting|new)\s+about\s+)?/i, 'Learned about ')
    .replace(/^(?:that\s+)?i\s+made\s+/i, '')
    .replace(/^(?:my|a|an|the)\s+/i, '')
    .trim();

  const candidate = cleanExtractedTitle(stripped || firstSentence).slice(0, 80);
  return formatTitleCase(candidate);
};

export function parseVoiceCommand(
  rawText,
  { timezone = 'UTC', referenceDate = new Date() } = {}
) {
  const tz = safeTimezone(timezone);
  const { originalText, body } = normalizeTranscript(rawText);

  if (!originalText) {
    return {
      intent: VOICE_INTENTS.UNKNOWN,
      matchType: 'empty',
      parser: 'rule_based_nlp_mvp',
      originalText: '',
      timezone: tz,
      fields: null,
      fieldMeta: {},
      missingFields: [],
      warnings: ['Please speak or enter a command so I can interpret it.'],
    };
  }

  // Detect date/time cues upfront to aid fallback intent classification.
  const dateInfo = extractDateInfo(body, tz, referenceDate);
  const timeInfo = extractTimeInfo(body);
  const durationInfo = extractDurationInfo(body);
  const hasDateOrTime = Boolean(dateInfo.date || timeInfo.time);

  const classification = classifyIntent(body, { hasDateOrTime });

  if (classification.intent === VOICE_INTENTS.UNKNOWN) {
    return {
      intent: VOICE_INTENTS.UNKNOWN,
      matchType: classification.matchType,
      parser: 'rule_based_nlp_mvp',
      originalText,
      timezone: tz,
      fields: null,
      fieldMeta: {},
      missingFields: [],
      warnings: [
        "I couldn't tell whether this should be a task, reminder, or journal entry. Please choose an action below or rephrase your command.",
      ],
    };
  }

  const warnings = [];
  const missingFields = [];
  const intent = classification.intent;

  if (intent === VOICE_INTENTS.CREATE_TASK) {
    const priorityInfo = inferPriority(classification.extractedBody);
    const categoryInfo = inferCategory(classification.extractedBody);

    const spansToRemove = [
      dateInfo.matched,
      ...timeInfo.matches,
      durationInfo.matched,
      priorityInfo.matched,
    ];
    let titleCandidate = removeMatchedSpans(classification.extractedBody, spansToRemove);
    titleCandidate = stripTaskLeadIns(titleCandidate);

    // Friendly gerund fix: "practicing DSA" -> "Practice DSA"
    titleCandidate = titleCandidate.replace(/^practicing\b/i, 'practice');

    const title = formatTitleCase(titleCandidate);

    if (classification.matchType === 'fallback_inferred') {
      warnings.push(
        'I interpreted this as a task based on the activity mentioned. Switch the action above if you meant a reminder or journal entry.'
      );
    }
    if (!title || title.length < 3) {
      missingFields.push('title');
      warnings.push('I could not extract a clear task title. Please add one below.');
    }
    if (dateInfo.warning) warnings.push(dateInfo.warning);
    if (timeInfo.warning) warnings.push(timeInfo.warning);
    if (dateInfo.date === null && timeInfo.time === null) {
      warnings.push(
        'No due date or time was mentioned. You can add them below or save without a deadline.'
      );
    }

    const descriptionParts = [];
    if (durationInfo.note) descriptionParts.push(durationInfo.note);
    if (classification.matchType !== 'explicit' && title) {
      descriptionParts.push(`From command: "${originalText}"`);
    }

    return {
      intent,
      matchType: classification.matchType,
      parser: 'rule_based_nlp_mvp',
      originalText,
      timezone: tz,
      fields: {
        title,
        description: descriptionParts.join(' · '),
        dueDate: dateInfo.date || '',
        dueTime: timeInfo.time || '',
        priority: priorityInfo.priority,
        category: categoryInfo.category,
        status: 'pending',
      },
      fieldMeta: {
        title: { source: title ? (classification.matchType === 'explicit' ? 'explicit' : 'inferred') : 'unset' },
        dueDate: { source: dateInfo.source, reason: dateInfo.reason },
        dueTime: { source: timeInfo.source, reason: timeInfo.reason },
        priority: { source: priorityInfo.source, reason: priorityInfo.reason },
        category: { source: categoryInfo.source, reason: categoryInfo.reason },
        status: { source: 'default', reason: 'default status' },
      },
      missingFields,
      warnings,
    };
  }

  if (intent === VOICE_INTENTS.CREATE_REMINDER) {
    const spansToRemove = [dateInfo.matched, ...timeInfo.matches];
    let titleCandidate = removeMatchedSpans(classification.extractedBody, spansToRemove);
    titleCandidate = titleCandidate.replace(/^(?:about|to|of|my)\s+/i, '');
    const title = formatTitleCase(titleCandidate);

    if (!title || title.length < 3) {
      missingFields.push('title');
      warnings.push('I could not extract a clear reminder title. Please add one below.');
    }
    if (dateInfo.warning) warnings.push(dateInfo.warning);
    if (timeInfo.warning) warnings.push(timeInfo.warning);
    if (!dateInfo.date) {
      missingFields.push('scheduledDate');
      warnings.push(
        title
          ? `I understood that you want to remember "${title}", but no date was specified. Please select a date to save this reminder.`
          : 'No date was specified. Please select a date before saving.'
      );
    }
    if (!timeInfo.time) {
      missingFields.push('scheduledTime');
      warnings.push('No time was specified. Please select a time before saving.');
    }

    return {
      intent,
      matchType: classification.matchType,
      parser: 'rule_based_nlp_mvp',
      originalText,
      timezone: tz,
      fields: {
        title,
        description: '',
        scheduledDate: dateInfo.date || '',
        scheduledTime: timeInfo.time || '',
        timezone: tz,
        status: 'pending',
      },
      fieldMeta: {
        title: { source: title ? 'explicit' : 'unset' },
        scheduledDate: { source: dateInfo.source, reason: dateInfo.reason },
        scheduledTime: { source: timeInfo.source, reason: timeInfo.reason },
        status: { source: 'default', reason: 'active (pending)' },
      },
      missingFields,
      warnings,
    };
  }

  // CREATE_JOURNAL_ENTRY
  const todayKey = toDateKeyInTz(referenceDate, tz);
  const title = deriveJournalTitle(classification.extractedBody, body);
  const content = formatSentenceStart(originalText);

  if (!title || title.length < 3) {
    missingFields.push('title');
    warnings.push('Please add a short title for this journal entry.');
  }
  if (dateInfo.warning) warnings.push(dateInfo.warning);

  return {
    intent,
    matchType: classification.matchType,
    parser: 'rule_based_nlp_mvp',
    originalText,
    timezone: tz,
    fields: {
      title,
      content,
      mood: '',
      tagsText: '',
      entryDate: dateInfo.date || todayKey,
    },
    fieldMeta: {
      title: { source: title ? 'inferred' : 'unset', reason: 'suggested from entry' },
      content: { source: 'explicit' },
      entryDate: {
        source: dateInfo.date ? dateInfo.source : 'default',
        reason: dateInfo.date ? dateInfo.reason : "today's date",
      },
      mood: { source: 'default', reason: 'optional' },
    },
    missingFields,
    warnings,
  };
}
