import { defineConfig } from 'vitest/config';

// Talks to the local Supabase through its real API. Start it first with `npm run db:start`.
export default defineConfig({
  test: {
    include: ['supabase/tests/**/*.test.ts'],
    globalSetup: ['supabase/tests/setup.ts'],
    testTimeout: 20_000,
  },
});
