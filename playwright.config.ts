import { defineConfig, devices } from '@playwright/test';
import { E2E_BASE_URL, E2E_PORT, E2E_VIEWPORT } from './e2e/constants/e2e.constants';

const isCi = Boolean(process.env['CI']);
const jsonReportFile = process.env['E2E_REPORT_FILE'];

/**
 * Browser tests against the real Angular app with a mocked API (see e2e/fixtures/api-mock.ts).
 * The `local` configuration points the app at http://localhost:3000, and every request there is
 * answered by the mock: no backend, database or secrets are needed.
 */
export default defineConfig({
  testDir: './e2e/specs',
  testMatch: '**/*.e2e.ts',
  outputDir: 'test-results/e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: 0,
  workers: isCi ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: jsonReportFile ? [['list'], ['json', { outputFile: jsonReportFile }]] : [['list']],
  use: {
    baseURL: E2E_BASE_URL,
    locale: 'uk-UA',
    timezoneId: 'Europe/Kyiv',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: E2E_VIEWPORT },
    },
  ],
  webServer: {
    command: `npx ng serve --configuration local --port ${E2E_PORT}`,
    url: E2E_BASE_URL,
    reuseExistingServer: !isCi,
    timeout: 180_000,
    env: { NG_CLI_ANALYTICS: 'false' },
  },
});
