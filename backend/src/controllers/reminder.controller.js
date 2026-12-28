import {
  createReminder,
  deleteReminder,
  getReminderById,
  listReminders,
  updateReminder,
} from '../services/reminder.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const create = async (req, res, next) => {
  try {
    const reminder = await createReminder(req.auth.userId, req.user.timezone, req.validatedBody);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Reminder created successfully',
      data: { reminder },
    });
  } catch (error) {
    return next(error);
  }
};

export const list = async (req, res, next) => {
  try {
    const result = await listReminders(req.auth.userId, req.user.timezone, req.validatedQuery);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reminders retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const reminder = await getReminderById(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reminder retrieved successfully',
      data: { reminder },
    });
  } catch (error) {
    return next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const reminder = await updateReminder(
      req.auth.userId,
      req.user.timezone,
      req.params.id,
      req.validatedBody
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reminder updated successfully',
      data: { reminder },
    });
  } catch (error) {
    return next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    const result = await deleteReminder(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reminder deleted successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
