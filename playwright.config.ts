import { defineConfig, devices } from '@playwright/test';

// Where the tests run. In GitHub Actions this is the GitHub Pages stage
// site. Locally, leave STAGE_URL unset and Playwright starts the app for you.
const stageUrl = process.env.STAGE_URL || 'http://localhost:4173/qa-agent-demo/';
const baseURL = stageUrl.endsWith('/') ? stageUrl : `${stageUrl}/`;
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  retries: process.env.CI ? 1 : 0, // one retry tells a real failure from a flaky one
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['github']] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions,
  },
  projects: [
    // Signs in once (password + authenticator code) and saves the session.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, storageState: '.auth/qa-agent.json' },
      dependencies: ['setup'],
    },
  ],
  webServer: process.env.STAGE_URL ? undefined : {
    command: 'node scripts/serve.mjs',
    url: baseURL,
    reuseExistingServer: true,
  },
});
