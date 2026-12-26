import { defineConfig } from 'vitest/config';

// Asks the real server, with a database of its own, over the network. See server/tests/setup.ts.
export default defineConfig({
  test: {
    include: ['server/tests/**/*.test.ts'],
    globalSetup: ['server/tests/setup.ts'],
    testTimeout: 20_000,
  },
});
