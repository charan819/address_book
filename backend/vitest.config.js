import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    },
    // Starting the in-memory MongoDB can take a few seconds the first time.
    hookTimeout: 120_000,
    testTimeout: 20_000,
  },
});
