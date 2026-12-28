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
