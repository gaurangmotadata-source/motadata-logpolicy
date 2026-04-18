/**
 * Base `data.fixture` — provides a `loggedInPage` fixture that all module
 * fixtures extend. Uses Playwright's `storageState` so every test starts
 * authenticated without re-running the login UI.
 *
 * TODO(auth): wire `storageState` generation via a global setup script that
 * performs a one-time UI login and saves the session to `.auth/user.json`.
 */

const { test: baseTest, expect } = require('@playwright/test');

exports.test = baseTest.extend({
  loggedInPage: async ({ page }, use) => {
    // The storageState is expected to be configured at the project level in
    // playwright.config.js (use: { storageState: '.auth/user.json' }).
    await use(page);
  },
});

exports.expect = expect;
