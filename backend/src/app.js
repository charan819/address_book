// Builds the Express app: global middleware, then routes, then error handling.
// It does NOT connect to the database or start listening; server.js does that.
// Keeping them separate lets the automated tests use the app without a real server.

import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { authRoutes } from './routes/authRoutes.js';
import { contactRoutes } from './routes/contactRoutes.js';
import { tagRoutes } from './routes/tagRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet()); // sensible security headers
  app.use(express.json({ limit: '100kb' })); // parse JSON bodies
  app.use(cookieParser()); // read cookies (for the refresh token)

  // Only needed when the frontend runs on a different origin (see .env.example).
  if (env.CORS_ORIGIN) {
    app.use((req, res, next) => {
      res.set('Access-Control-Allow-Origin', env.CORS_ORIGIN);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') return res.status(204).end();
      next();
    });
  }

  app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/contacts', contactRoutes);
  app.use('/api/v1/tags', tagRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
