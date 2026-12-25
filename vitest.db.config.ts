import { defineConfig } from 'vitest/config';

// Talks to whichever database runs on this computer through its real API, and starts the stand-in
// when there is none.
export default defineConfig({
  test: {
    include: ['supabase/tests/**/*.test.ts'],
    globalSetup: ['supabase/tests/setup.ts'],
    testTimeout: 20_000,
  },
});
