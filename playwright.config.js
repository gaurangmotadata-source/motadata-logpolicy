// @ts-check
const { defineConfig, devices } = require('@playwright/test');
require('dotenv').config();

const BASE_URL = process.env.PORTAL_BASE_URL ?? 'https://172.16.15.209';
const STORAGE_STATE = '.auth/user.json';

module.exports = defineConfig({
  testDir: './tests',
  testMatch: ['**/log-policy/**/*.spec.js'],
  // Motadata portal appears to enforce single-session-per-user auth, so
  // parallel workers stomp each other's storageState. Pin to 1 until the
  // test environment supports multiple concurrent sessions.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],

  globalSetup: require.resolve('./global-setup'),

  use: {
    baseURL: BASE_URL,
    storageState: STORAGE_STATE,
    ignoreHTTPSErrors: true,
    // The Take Action panel sits low; taller viewport avoids mis-scrolls.
    viewport: { width: 1600, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  // Demo pauses inflate per-test time — 3 pauses × 20s + form work easily
  // clears 90s per spec.
  timeout: 180_000,
  expect: {
    timeout: 10_000,
  },

  // Firefox currently fails on readonly-input dropdown clicks — Ant Design's
  // custom v-popover triggers are Chromium-friendly. Add Firefox back once the
  // trigger-opening interaction is Firefox-compatible.
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1600, height: 1000 },
      },
    },
  ],
});
