import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      // Where the in-memory MongoDB binary is downloaded once and reused
      // (fixed path, so tests work no matter which folder you run them from).
      MONGOMS_DOWNLOAD_DIR: fileURLToPath(
        new URL('./node_modules/.cache/mongodb-memory-server', import.meta.url),
      ),
    },
    // Starting the in-memory MongoDB can take a few seconds the first time.
    hookTimeout: 120_000,
    testTimeout: 20_000,
  },
});
