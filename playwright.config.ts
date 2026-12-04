import { defineConfig, devices } from '@playwright/test';

const installedChannel = process.env.ATELIER_E2E_BROWSER ?? (process.platform === 'win32' ? 'msedge' : undefined);

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45000,
  expect: {timeout: 12000},
  workers: 1,
  reporter: 'list',
  globalSetup: './tests/e2e/setup.ts',
  use: {
    ...devices['Desktop Edge'],
    channel: installedChannel,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    launchOptions: {args:['--no-proxy-server']},
  },
});
