const safeTimezone = (timezone) => {
  if (!timezone) return 'UTC';
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return timezone;
  } catch {
    return 'UTC';
  }
};

export const getGreeting = (timezone, now = new Date()) => {
  const tz = safeTimezone(timezone);
  const hour =
    Number(
      new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hourCycle: 'h23',
        timeZone: tz,
      }).format(now)
    ) % 24;

  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export const formatFullDate = (timezone, now = new Date()) => {
  const tz = safeTimezone(timezone);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: tz,
  }).format(now);
};

export const formatDateShort = (value, timezone) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: safeTimezone(timezone),
  }).format(date);
};

export const formatDateTime = (value, timezone) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: safeTimezone(timezone),
  }).format(date);
};

export const toDateKeyInTz = (value, timezone) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimezone(timezone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
};

export const getTodayDateInput = (timezone) => toDateKeyInTz(new Date(), timezone);

export const toDateTimeLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

export const isTaskOverdueInTz = (task, timezone) => {
  if (!task?.dueDate || task.status === 'completed') return false;
  const dueKey = toDateKeyInTz(task.dueDate, timezone);
  const todayKey = getTodayDateInput(timezone);
  return Boolean(dueKey && todayKey && dueKey < todayKey);
};

export const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getFirstName = (name) => {
  if (!name || typeof name !== 'string') return 'there';
  return name.trim().split(/\s+/)[0] || 'there';
};
