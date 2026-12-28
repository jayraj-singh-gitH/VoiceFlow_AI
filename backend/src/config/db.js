import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastError = null;

export const getDatabaseStatus = () => {
  if (!env.mongodbUri) {
    return {
      configured: false,
      state: 'unconfigured',
    };
  }

  return {
    configured: true,
    state: READY_STATES[mongoose.connection.readyState] || 'unknown',
    ...(lastError && !env.isProduction ? { detail: lastError } : {}),
  };
};

export const connectDatabase = async () => {
  if (!env.mongodbUri) {
    console.warn(
      '[db] MONGODB_URI is not set. Starting without a database connection. Set it in backend/.env to enable persistence.'
    );
    return false;
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    lastError = null;
    console.log('[db] Connected to MongoDB.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (error) => {
    lastError = error.message;
    console.error('[db] MongoDB error:', error.message);
  });

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    lastError = error.message;
    console.error('[db] Failed to connect to MongoDB:', error.message);
    return false;
  }
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
