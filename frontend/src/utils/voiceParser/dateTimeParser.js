import { toDateKeyInTz } from '../date.js';

const WEEKDAYS = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

const MONTHS = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const NUMBER_WORDS = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

// Default time-of-day mappings (used only when no explicit clock time is mentioned).
export const DEFAULT_TIME_MAPPINGS = [
  { regex: /\b(?:early\s+morning)\b/i, time: '07:00', phrase: 'early morning' },
  { regex: /\b(?:late\s+morning)\b/i, time: '11:00', phrase: 'late morning' },
  { regex: /\b(?:late\s+evening)\b/i, time: '20:00', phrase: 'late evening' },
  { regex: /\b(?:after\s+lunch)\b/i, time: '14:00', phrase: 'after lunch' },
  { regex: /\b(?:morning)\b/i, time: '08:00', phrase: 'morning' },
  { regex: /\b(?:noon|midday)\b/i, time: '12:00', phrase: 'noon' },
  { regex: /\b(?:afternoon)\b/i, time: '13:00', phrase: 'afternoon' },
  { regex: /\b(?:evening)\b/i, time: '18:00', phrase: 'evening' },
  { regex: /\b(?:tonight)\b/i, time: '21:00', phrase: 'tonight', impliesToday: true },
  { regex: /\b(?:night)\b/i, time: '21:00', phrase: 'night' },
  { regex: /\b(?:midnight)\b/i, time: '00:00', phrase: 'midnight' },
];

const pad2 = (n) => String(n).padStart(2, '0');

const formatDateKey = (year, month, day) => `${year}-${pad2(month)}-${pad2(day)}`;

export const isValidCalendarDate = (year, month, day) => {
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
};

export const addDaysToDateKey = (dateKey, deltaDays) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return formatDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
};

const getWeekdayFromDateKey = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const safeTimezone = (timezone) => {
  if (!timezone) return 'UTC';
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return timezone;
  } catch {
    return 'UTC';
  }
};

const getZonedParts = (date, timezone) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const map = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour % 24,
    minute: map.minute,
    second: map.second,
  };
};

// Converts local YYYY-MM-DD + HH:MM in `timezone` to an exact UTC ISO string (DST-safe).
export const zonedDateTimeToIso = (dateKey, timeStr, timezone = 'UTC') => {
  if (!dateKey || !timeStr) return null;
  const dateMatch = String(dateKey).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = String(timeStr).trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (!isValidCalendarDate(year, month, day)) return null;

  const tz = safeTimezone(timezone);
  const approxUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  const offsetMsAt = (ms) => {
    const parts = getZonedParts(new Date(ms), tz);
    const asUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
      0
    );
    return asUtc - Math.floor(ms / 1000) * 1000;
  };

  const firstOffset = offsetMsAt(approxUtcMs);
  let candidateMs = approxUtcMs - firstOffset;
  const secondOffset = offsetMsAt(candidateMs);
  if (secondOffset !== firstOffset) {
    candidateMs = approxUtcMs - secondOffset;
  }

  return new Date(candidateMs).toISOString();
};

const parseCountToken = (token) => {
  const lower = token.toLowerCase();
  if (lower in NUMBER_WORDS) return NUMBER_WORDS[lower];
  const n = Number(lower);
  return Number.isInteger(n) && n > 0 && n <= 365 ? n : null;
};

export const extractDateInfo = (text, timezone, referenceDate = new Date()) => {
  const tz = safeTimezone(timezone);
  const todayKey = toDateKeyInTz(referenceDate, tz);
  const [todayYear, todayMonth, todayDay] = todayKey.split('-').map(Number);
  const todayWeekday = getWeekdayFromDateKey(todayKey);

  // 1. ISO date: 2026-12-31
  const isoMatch = text.match(/\b(?:(?:on|by|before|for|due(?:\s+on)?)\s+)?(\d{4}-\d{2}-\d{2})\b/i);
  if (isoMatch) {
    const [y, m, d] = isoMatch[1].split('-').map(Number);
    if (isValidCalendarDate(y, m, d)) {
      return {
        date: isoMatch[1],
        matched: isoMatch[0],
        source: 'explicit',
        reason: null,
        warning: null,
      };
    }
    return {
      date: null,
      matched: null,
      source: 'unset',
      reason: null,
      warning: `Date "${isoMatch[1]}" is not a valid calendar date.`,
    };
  }

  // 2. "day after tomorrow"
  const dayAfterMatch = text.match(
    /\b(?:(?:on|by|before|for)\s+)?(?:the\s+)?day\s+after\s+tomorrow\b/i
  );
  if (dayAfterMatch) {
    return {
      date: addDaysToDateKey(todayKey, 2),
      matched: dayAfterMatch[0],
      source: 'explicit',
      reason: 'from "day after tomorrow"',
      warning: null,
    };
  }

  // 3. "in two days" / "in 3 days" / "in a week" / "in 2 weeks"
  const inDaysMatch = text.match(
    /\b(?:in)\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+(days?|weeks?)\b/i
  );
  if (inDaysMatch) {
    const count = parseCountToken(inDaysMatch[1]);
    if (count !== null) {
      const multiplier = inDaysMatch[2].toLowerCase().startsWith('week') ? 7 : 1;
      const resolved = addDaysToDateKey(todayKey, count * multiplier);
      return {
        date: resolved,
        matched: inDaysMatch[0],
        source: 'inferred',
        reason: `from "${inDaysMatch[0].trim()}"`,
        warning: null,
      };
    }
  }

  // 4. "by the end of this week" / "end of the week"
  const eowMatch = text.match(/\b(?:(?:by|at|before)\s+)?(?:the\s+)?end\s+of\s+(?:this|the)\s+week\b/i);
  if (eowMatch) {
    // End of week defaults to the upcoming Friday (or Sunday if today is already Sat/Sun).
    let daysUntil = 5 - todayWeekday;
    if (daysUntil < 0) daysUntil = 7 - todayWeekday;
    const resolved = addDaysToDateKey(todayKey, daysUntil);
    return {
      date: resolved,
      matched: eowMatch[0],
      source: 'inferred',
      reason: 'from "end of this week"',
      warning: `Interpreted "${eowMatch[0].trim()}" as ${resolved}. Please verify.`,
    };
  }

  // 5. "this weekend" (nearest upcoming Saturday; if today is Saturday/Sunday, keep today)
  const weekendMatch = text.match(/\b(?:(?:on|by|for|over|during)\s+)?(?:this|the)\s+weekend\b/i);
  if (weekendMatch) {
    const diff = todayWeekday === 0 || todayWeekday === 6 ? 0 : 6 - todayWeekday;
    const resolved = addDaysToDateKey(todayKey, diff);
    return {
      date: resolved,
      matched: weekendMatch[0],
      source: 'inferred',
      reason: 'from "this weekend"',
      warning: `Interpreted "${weekendMatch[0].trim()}" as ${resolved}. Please adjust if you meant Sunday.`,
    };
  }

  // 6. "tomorrow" / "today"
  const relMatch = text.match(/\b(?:(?:on|by|before|for)\s+)?(tomorrow|today)\b/i);
  if (relMatch) {
    const token = relMatch[1].toLowerCase();
    return {
      date: token === 'tomorrow' ? addDaysToDateKey(todayKey, 1) : todayKey,
      matched: relMatch[0],
      source: 'explicit',
      reason: `from "${token}"`,
      warning: null,
    };
  }

  // 7. "tonight" implies today (matched separately from time so time parser can also see it).
  if (/\btonight\b/i.test(text)) {
    return {
      date: todayKey,
      matched: null, // leave matched for time extractor so title cleaning strips it once
      source: 'inferred',
      reason: 'from "tonight"',
      warning: null,
    };
  }

  // 8. Month Day [Year] (e.g. "on December 30" or "Jan 5, 2027")
  const monthNames = Object.keys(MONTHS).join('|');
  const monthDayRegex = new RegExp(
    `\\b(?:(?:on|by|before|for)\\s+)?(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`,
    'i'
  );
  const mdMatch = text.match(monthDayRegex);
  if (mdMatch) {
    const month = MONTHS[mdMatch[1].toLowerCase()];
    const day = Number(mdMatch[2]);
    let year = mdMatch[3] ? Number(mdMatch[3]) : todayYear;
    if (!mdMatch[3] && (month < todayMonth || (month === todayMonth && day < todayDay))) {
      year += 1;
    }
    if (isValidCalendarDate(year, month, day)) {
      return {
        date: formatDateKey(year, month, day),
        matched: mdMatch[0],
        source: 'explicit',
        reason: null,
        warning: null,
      };
    }
    return {
      date: null,
      matched: null,
      source: 'unset',
      reason: null,
      warning: `Could not verify date "${mdMatch[0].trim()}".`,
    };
  }

  // 9. Day Month [Year] (e.g. "30 December 2026")
  const dayMonthRegex = new RegExp(
    `\\b(?:(?:on|by|before|for)\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:,?\\s+(\\d{4}))?\\b`,
    'i'
  );
  const dmMatch = text.match(dayMonthRegex);
  if (dmMatch) {
    const day = Number(dmMatch[1]);
    const month = MONTHS[dmMatch[2].toLowerCase()];
    let year = dmMatch[3] ? Number(dmMatch[3]) : todayYear;
    if (!dmMatch[3] && (month < todayMonth || (month === todayMonth && day < todayDay))) {
      year += 1;
    }
    if (isValidCalendarDate(year, month, day)) {
      return {
        date: formatDateKey(year, month, day),
        matched: dmMatch[0],
        source: 'explicit',
        reason: null,
        warning: null,
      };
    }
  }

  // 10. Specific weekday: "by Friday", "next Monday", "on Sunday", "this Tuesday"
  // Nearest upcoming occurrence is used for both "by Friday" and "next Monday"
  // (if today IS that weekday, "next <day>" jumps +7 days; "this <day>" stays today).
  const weekdayNames = Object.keys(WEEKDAYS).join('|');
  const weekdayRegex = new RegExp(
    `\\b(?:(on|by|before|for)\\s+)?(?:(this|next)\\s+)?(${weekdayNames})\\b`,
    'i'
  );
  const wdMatch = text.match(weekdayRegex);
  if (wdMatch && (wdMatch[1] || wdMatch[2])) {
    const modifier = (wdMatch[2] || '').toLowerCase();
    const targetDay = WEEKDAYS[wdMatch[3].toLowerCase()];
    let diff = (targetDay - todayWeekday + 7) % 7;

    if (modifier === 'next') {
      diff = diff === 0 ? 7 : diff;
    } else if (diff === 0) {
      diff = modifier === 'this' ? 0 : 7;
    }

    const resolvedDate = addDaysToDateKey(todayKey, diff);
    return {
      date: resolvedDate,
      matched: wdMatch[0],
      source: 'inferred',
      reason: `from "${wdMatch[0].trim()}"`,
      warning: `Interpreted "${wdMatch[0].trim()}" as ${resolvedDate}. Please confirm this date.`,
    };
  }

  // 11. "next week" (nearest upcoming Monday)
  const nextWeekMatch = text.match(/\b(?:(?:on|by|for|during)\s+)?next\s+week\b/i);
  if (nextWeekMatch) {
    let diff = (1 - todayWeekday + 7) % 7;
    if (diff === 0) diff = 7;
    const resolved = addDaysToDateKey(todayKey, diff);
    return {
      date: resolved,
      matched: nextWeekMatch[0],
      source: 'inferred',
      reason: 'from "next week" (next Monday)',
      warning: `Interpreted "${nextWeekMatch[0].trim()}" as ${resolved}. Please adjust if needed.`,
    };
  }

  return {
    date: null,
    matched: null,
    source: 'unset',
    reason: null,
    warning: null,
  };
};

export const extractTimeInfo = (text) => {
  // Find any vague period first so it can both disambiguate bare hours ("evening at 7")
  // and provide a default time when no explicit clock time is spoken.
  let vagueInfo = null;
  for (const mapping of DEFAULT_TIME_MAPPINGS) {
    const match = text.match(mapping.regex);
    if (match) {
      vagueInfo = {
        time: mapping.time,
        phrase: mapping.phrase,
        matched: match[0],
      };
      break;
    }
  }

  // 1. Explicit 12-hour clock: "at 5 PM", "5:30pm", "at 10 a.m."
  const match12 = text.match(
    /\b(?:(?:at|by|around)\s+)?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i
  );
  if (match12) {
    let hour = Number(match12[1]);
    const minute = match12[2] ? Number(match12[2]) : 0;
    const isPm = match12[3].toLowerCase() === 'pm';
    if (isPm && hour < 12) hour += 12;
    if (!isPm && hour === 12) hour = 0;

    return {
      time: `${pad2(hour)}:${pad2(minute)}`,
      matches: [match12[0], vagueInfo?.matched].filter(Boolean),
      source: 'explicit',
      reason: null,
      warning: null,
    };
  }

  // 2. Explicit 24-hour clock: "at 17:00", "by 09:30"
  const match24 = text.match(/\b(?:(?:at|by|around)\s+)([01]?\d|2[0-3]):([0-5]\d)\b/i);
  if (match24) {
    return {
      time: `${pad2(Number(match24[1]))}:${pad2(Number(match24[2]))}`,
      matches: [match24[0], vagueInfo?.matched].filter(Boolean),
      source: 'explicit',
      reason: null,
      warning: null,
    };
  }

  // 3. Bare hour with preposition: "at 3", "morning at 10", "meeting at 3:30"
  const bareHourMatch = text.match(/\b(?:at|by|around)\s+(1[0-2]|0?[1-9])(?::([0-5]\d))?\b(?!\s*(?:am|pm)\b)/i);
  if (bareHourMatch) {
    let hour = Number(bareHourMatch[1]);
    const minute = bareHourMatch[2] ? Number(bareHourMatch[2]) : 0;
    let source = 'inferred';
    let warning = null;
    let reason = `from "${bareHourMatch[0].trim()}"`;

    if (vagueInfo) {
      const period = vagueInfo.phrase;
      const isPmPeriod = ['afternoon', 'after lunch', 'evening', 'late evening', 'night', 'tonight'].includes(period);
      if (isPmPeriod && hour < 12) {
        hour += 12;
      } else if (period === 'early morning' || period === 'morning' || period === 'late morning') {
        if (hour === 12) hour = 0;
      }
      source = 'explicit';
      reason = `from "${bareHourMatch[0].trim()}" (${period})`;
    } else {
      // No AM/PM or period: 1-7 defaults to PM (daytime), 8-11 defaults to AM.
      if (hour >= 1 && hour <= 7) {
        hour += 12;
        warning = `AM/PM was not specified — interpreted "${bareHourMatch[0].trim()}" as ${hour > 12 ? hour - 12 : hour}:${pad2(minute)} PM.`;
      } else if (hour >= 8 && hour <= 11) {
        warning = `AM/PM was not specified — interpreted "${bareHourMatch[0].trim()}" as ${hour}:${pad2(minute)} AM.`;
      } else {
        warning = `AM/PM was not specified — interpreted "${bareHourMatch[0].trim()}" as 12:${pad2(minute)} PM.`;
      }
    }

    return {
      time: `${pad2(hour)}:${pad2(minute)}`,
      matches: [bareHourMatch[0], vagueInfo?.matched].filter(Boolean),
      source,
      reason,
      warning,
    };
  }

  // 4. Vague time-of-day expression only ("morning", "evening", "after lunch", etc.)
  if (vagueInfo) {
    return {
      time: vagueInfo.time,
      matches: [vagueInfo.matched],
      source: 'inferred',
      reason: `inferred from "${vagueInfo.phrase}"`,
      warning: null,
    };
  }

  return {
    time: null,
    matches: [],
    source: 'unset',
    reason: null,
    warning: null,
  };
};

// Extracts duration phrases like "for two hours" so they can be kept in description.
export const extractDurationInfo = (text) => {
  const match = text.match(
    /\bfor\s+(\d+|a|an|one|two|three|four|five|six|half(?:\s+an)?)\s+(hours?|hrs?|minutes?|mins?)\b/i
  );
  if (!match) return { note: null, matched: null };
  return {
    note: `Duration: ${match[0].replace(/^for\s+/i, '').trim()}`,
    matched: match[0],
  };
};
