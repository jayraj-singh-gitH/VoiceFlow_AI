import {
  createJournalEntry,
  deleteJournalEntry,
  getJournalEntryById,
  listJournalEntries,
  updateJournalEntry,
} from '../services/journal.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const create = async (req, res, next) => {
  try {
    const entry = await createJournalEntry(req.auth.userId, req.user.timezone, req.validatedBody);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Journal entry created successfully',
      data: { entry },
    });
  } catch (error) {
    return next(error);
  }
};

export const list = async (req, res, next) => {
  try {
    const result = await listJournalEntries(req.auth.userId, req.validatedQuery);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Journal entries retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const entry = await getJournalEntryById(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Journal entry retrieved successfully',
      data: { entry },
    });
  } catch (error) {
    return next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const entry = await updateJournalEntry(
      req.auth.userId,
      req.user.timezone,
      req.params.id,
      req.validatedBody
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Journal entry updated successfully',
      data: { entry },
    });
  } catch (error) {
    return next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    const result = await deleteJournalEntry(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Journal entry deleted successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
