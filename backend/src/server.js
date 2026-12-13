// Entry point: connect to MongoDB, then start the HTTP server.
//   npm run dev   → restarts automatically when you save a file
//   npm start     → plain start

import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { createApp } from './app.js';

try {
  await connectDb(env.MONGODB_URI);
} catch (err) {
  console.error('❌ Could not connect to MongoDB. Is Docker running? Try: docker compose up -d');
  console.error(`   ${err.message}`);
  process.exit(1);
}

const server = createApp().listen(env.PORT, () => {
  console.log(`🚀 API running at http://localhost:${env.PORT}/api/v1`);
});

// Close cleanly on Ctrl+C so the database connection isn't left hanging.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  });
}
