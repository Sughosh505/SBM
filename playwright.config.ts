import { defineConfig } from '@playwright/test';
import { DB_PORT, TEST_PORT } from './scripts/ports.mjs';

// Tests and app agree on the phone's time zone, on every computer.
process.env.TZ = 'Asia/Kolkata';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/.results',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI || process.env.SBM_COPY ? 2 : 8,
  timeout: 40_000,
  expect: { timeout: 6_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${TEST_PORT}`,
    // Cloud machines have Chrome in a place that Playwright does not look in, and say where.
    ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : { channel: 'chrome' }),
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    actionTimeout: 5_000,
    screenshot: 'only-on-failure',
  },
  // A fresh build each run: closer to what ships than the dev server, and it loads faster. React's
  // own warnings stay on, and a test fails when one appears.
  webServer: [
    // The stand-in, unless a database is running already. On GitHub that is the real Supabase.
    { command: 'node --no-warnings scripts/database.mjs', port: DB_PORT, reuseExistingServer: true },
    {
      command: 'npx vite build --mode development --outDir e2e/.build --emptyOutDir --logLevel warn && npx vite preview --outDir e2e/.build',
      url: `http://localhost:${TEST_PORT}`,
      env: { NODE_ENV: 'development' },
      reuseExistingServer: false,
    },
  ],
});
