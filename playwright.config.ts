import { defineConfig, devices } from '@playwright/test';

const PORT = 3201;
const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? 'postgres://fittrack:fittrack@localhost:5472/fittrack_e2e';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    locale: 'es-PE',
    timezoneId: 'America/Lima',
  },
  projects: [
    // Viewport, DPR y user agent del iPhone 14 sobre Chromium
    { name: 'iphone-14', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: 'npx tsx scripts/e2e-server.ts',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      PORT: String(PORT),
      HOSTNAME: '127.0.0.1',
      DATABASE_URL: E2E_DATABASE_URL,
      SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e-secret',
      ALLOW_REGISTRATION: 'true',
      COOKIE_SECURE: 'false',
      TZ: 'America/Lima',
    },
  },
});
