// End-to-end (browser) tests. A robot opens Chromium and uses the app like a real person.
//
//   npm run test:e2e          run the tests (starts the API + web app automatically)
//   npm run test:e2e:report   open the HTML report with screenshots, videos and traces
//
// The tests use their OWN database (address-book-e2e) and ports (5055 / 4300),
// so they never touch your real data or clash with `npm run dev`.

import { defineConfig, devices } from '@playwright/test';

const API_PORT = 5055;
const WEB_PORT = 4300;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    screenshot: 'on',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm --prefix backend start',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      env: {
        PORT: String(API_PORT),
        MONGODB_URI: 'mongodb://localhost:27017/address-book-e2e',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm --prefix frontend start -- --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
