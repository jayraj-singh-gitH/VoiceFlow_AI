import { getDashboardOverview } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const overview = async (req, res, next) => {
  try {
    const data = await getDashboardOverview(req.auth.userId, req.user.timezone);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Dashboard overview retrieved successfully',
      data,
    });
  } catch (error) {
    return next(error);
  }
};
