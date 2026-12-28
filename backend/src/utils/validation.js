import mongoose from 'mongoose';

const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;

export const isValidTimezone = (value) => {
  if (typeof value !== 'string' || value.trim().length === 0) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value.trim() });
    return true;
  } catch {
    return false;
  }
};

export const normalizeEmail = (email) => {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
};

export const isValidObjectId = (value) => {
  if (typeof value !== 'string') return false;
  return OBJECT_ID_HEX_REGEX.test(value) && mongoose.Types.ObjectId.isValid(value);
};

export const escapeRegex = (value) => {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
