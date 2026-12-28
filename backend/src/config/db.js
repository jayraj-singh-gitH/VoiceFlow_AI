import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastError = null;
let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    lastError = null;
    console.log('[db] Connected to MongoDB.');
  });

  mongoose.connection.on('reconnected', () => {
    lastError = null;
    console.log('[db] Reconnected to MongoDB.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (error) => {
    // Store only the high-level error message (never the connection URI).
    lastError = error.name || 'DatabaseError';
    console.error('[db] MongoDB error:', error.message);
  });
};

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;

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

export const connectDatabase = async (uri = env.mongodbUri) => {
  if (!uri) {
    console.warn(
      '[db] MONGODB_URI is not set. Starting without a database connection. Database-dependent endpoints will return 503 until configured.'
    );
    return false;
  }

  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    lastError = error.name || 'ConnectionError';
    console.error('[db] Failed to connect to MongoDB:', error.message);
    return false;
  }
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
