import { env } from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getHealth = (req, res) => {
  const database = getDatabaseStatus();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Voiceflow AI API is running',
    data: {
      service: 'voiceflow-ai-backend',
      status: 'ok',
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database,
    },
  });
};
