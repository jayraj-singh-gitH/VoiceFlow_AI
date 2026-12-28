import app from './src/app.js';
import { env } from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/db.js';

let server;

const startServer = async () => {
  await connectDatabase();

  server = app.listen(env.port, () => {
    console.log(
      `[server] Voiceflow AI API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
};

const shutdown = async (signal) => {
  console.log(`[server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
