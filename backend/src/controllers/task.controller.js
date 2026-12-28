import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../services/task.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const create = async (req, res, next) => {
  try {
    const task = await createTask(req.auth.userId, req.user.timezone, req.validatedBody);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Task created successfully',
      data: { task },
    });
  } catch (error) {
    return next(error);
  }
};

export const list = async (req, res, next) => {
  try {
    const result = await listTasks(req.auth.userId, req.user.timezone, req.validatedQuery);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Tasks retrieved successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const task = await getTaskById(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Task retrieved successfully',
      data: { task },
    });
  } catch (error) {
    return next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const task = await updateTask(
      req.auth.userId,
      req.user.timezone,
      req.params.id,
      req.validatedBody
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Task updated successfully',
      data: { task },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const task = await updateTaskStatus(req.auth.userId, req.params.id, req.validatedBody.status);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Task status updated successfully',
      data: { task },
    });
  } catch (error) {
    return next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    const result = await deleteTask(req.auth.userId, req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Task deleted successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
