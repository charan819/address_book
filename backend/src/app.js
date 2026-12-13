// Builds the Express app: global middleware, then routes, then error handling.
// It does NOT connect to the database or start listening; server.js does that.
// Keeping them separate lets the automated tests use the app without a real server.
//
// In production the same app also serves the built Angular website, so the site and
// the API share one address (one origin). That keeps the secure login cookie working
// without any CORS setup (see docs/learning/10-deployment.md).

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, isProduction } from './config/env.js';
import { authRoutes } from './routes/authRoutes.js';
import { contactRoutes } from './routes/contactRoutes.js';
import { tagRoutes } from './routes/tagRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Where `npm --prefix frontend run build` puts the website files.
const FRONTEND_DIR = fileURLToPath(
  new URL('../../frontend/dist/frontend/browser', import.meta.url),
);

export function createApp() {
  const app = express();

  app.disable('x-powered-by');

  // On Render (and most hosts) requests pass through one proxy first. Trusting it lets
  // Express see the visitor's real IP (for rate limiting) and that the request was HTTPS.
  if (isProduction) app.set('trust proxy', 1);

  // Security headers. The Content-Security-Policy says which sites the page may load
  // things from: only ourselves, plus Google Fonts for the font and the icons.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
        },
      },
    }),
  );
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

  // Production: serve the Angular website.
  if (isProduction && existsSync(FRONTEND_DIR)) {
    app.use(express.static(FRONTEND_DIR, { index: false }));
    // Any other page URL (e.g. /contacts/123 after a refresh) gets index.html,
    // and Angular's router shows the right page in the browser.
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
      res.sendFile('index.html', { root: FRONTEND_DIR });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
