import { defineConfig } from '@playwright/test';
import { config } from './utils/config';

export default defineConfig({
  testDir: './tests',

  // Run tests sequentially to prevent browser instance conflicts
  workers: 1,

  timeout: 120000,
  retries: 0,
  reporter: [['html', { outputFolder: 'playwright-report' }]],
  use: {
    headless: false,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 30000,
    navigationTimeout: 60000,
    viewport: null,
    launchOptions: {
      args: [
        '--start-maximized',
        '--disable-features=PrivateNetworkAccessSendPreflights',
        '--disable-web-security',
        '--no-sandbox',
      ],
    },
  },

  // Global teardown: Purge auth state after ALL tests complete
  globalTeardown: './utils/globalTeardown.ts',

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: {
        // Use stored auth state for authenticated tests (valid scenarios)
        storageState: config.authStatePath,
      },
      dependencies: ['setup'],
      // Only run valid login tests (TC01, TC09) in authenticated project
      grep: /NSP Envision — Valid Login/,
    },
    {
      name: 'unauthenticated',
      // Explicitly no storageState — for invalid/unauthenticated test scenarios
      // This ensures a fresh browser context with no stored cookies/localStorage
      use: {
        storageState: undefined,
      },
      // Only run invalid login tests (TC02-TC08) in unauthenticated project
      grep: /NSP Envision — Invalid Login Scenarios/,
    },
    {
      name: 'userManagement',
      testMatch: /userManagement\.spec\.ts/,
      use: {
        storageState: config.authStatePath,
      },
      dependencies: ['setup'],
    },
    {
      name: 'db-tests',
      testMatch: /dbUserFetch\.spec\.ts/,
      use: {
        storageState: undefined,
      },
    },
    {
      name: 'chromium-default',
      // Default project that runs all tests not matched by other projects
      grepFailed: true,
      use: {
        storageState: config.authStatePath,
      },
      dependencies: ['setup'],
    },
  ],
});
