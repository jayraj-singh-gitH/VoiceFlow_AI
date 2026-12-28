import { isValidTimezone } from './validation.js';

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const safeTz = (timezone) => (isValidTimezone(timezone) ? timezone : 'UTC');

const getZonedDateParts = (date, timezone) => {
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

// Returns timezone offset in ms (localTime - utcTime) at the given UTC instant.
const getTimezoneOffsetMs = (date, timezone) => {
  const parts = getZonedDateParts(date, timezone);
  const asUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    0
  );
  const flooredUtcMs = Math.floor(date.getTime() / 1000) * 1000;
  return asUtcMs - flooredUtcMs;
};

// Converts a wall-clock date/time in `timezone` into its exact UTC Date instant.
export const zonedDateTimeToUtc = (
  { year, month, day, hour = 0, minute = 0, second = 0, ms = 0 },
  timezone
) => {
  const tz = safeTz(timezone);
  const approxUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const firstOffset = getTimezoneOffsetMs(new Date(approxUtcMs), tz);
  let candidateMs = approxUtcMs - firstOffset;
  // Second pass handles DST transition boundaries accurately.
  const secondOffset = getTimezoneOffsetMs(new Date(candidateMs), tz);
  if (secondOffset !== firstOffset) {
    candidateMs = approxUtcMs - secondOffset;
  }
  return new Date(candidateMs);
};

// Returns exact UTC start/end instants for "today" in the user's timezone.
export const getZonedDayBounds = (timezone, referenceDate = new Date()) => {
  const tz = safeTz(timezone);
  const parts = getZonedDateParts(referenceDate, tz);

  const startOfDay = zonedDateTimeToUtc(
    { year: parts.year, month: parts.month, day: parts.day, hour: 0, minute: 0, second: 0, ms: 0 },
    tz
  );

  // Next calendar day start minus 1ms handles 23h/25h DST days cleanly.
  const nextUtcAnchor = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  const startOfNextDay = zonedDateTimeToUtc(
    {
      year: nextUtcAnchor.getUTCFullYear(),
      month: nextUtcAnchor.getUTCMonth() + 1,
      day: nextUtcAnchor.getUTCDate(),
      hour: 0,
      minute: 0,
      second: 0,
      ms: 0,
    },
    tz
  );

  const endOfDay = new Date(startOfNextDay.getTime() - 1);
  const dateKey = `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(
    2,
    '0'
  )}-${String(parts.day).padStart(2, '0')}`;

  return { startOfDay, endOfDay, startOfNextDay, dateKey, timezone: tz };
};

// Parses either "YYYY-MM-DD" (interpreted as start of that day in `timezone`) or full ISO string.
export const parseDateInput = (value, timezone = 'UTC') => {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  const dateOnlyMatch = trimmed.match(DATE_ONLY_REGEX);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return null;
    }
    return zonedDateTimeToUtc({ year, month, day, hour: 0, minute: 0, second: 0, ms: 0 }, timezone);
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};
