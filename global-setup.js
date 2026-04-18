// @ts-check
/**
 * One-time UI login that produces `.auth/user.json` for all tests.
 *
 * Env vars (loaded from .env by playwright.config.js):
 *   PORTAL_BASE_URL   e.g. https://172.16.15.209
 *   PORTAL_USERNAME
 *   PORTAL_PASSWORD
 *
 * TODO(selector): confirm login form field labels / submit button against
 * the real Motadata login page.
 */

const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const STORAGE_PATH = path.resolve('.auth/user.json');

module.exports = async () => {
  const baseURL = process.env.PORTAL_BASE_URL ?? 'https://172.16.15.209';
  const username = process.env.PORTAL_USERNAME;
  const password = process.env.PORTAL_PASSWORD;

  if (!username || !password) {
    throw new Error(
      '[global-setup] PORTAL_USERNAME and PORTAL_PASSWORD must be set in .env',
    );
  }

  fs.mkdirSync(path.dirname(STORAGE_PATH), { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await context.newPage();

  await page.goto('/login');
  // The Motadata login form (Ant Design) uses placeholder-only inputs — no
  // <label> or aria-label — so getByPlaceholder is the correct locator.
  await page.getByRole('textbox', { name: /^username$/i }).fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: /^login$/i }).first().click();

  // Wait for navigation away from /login as the post-login signal.
  await page.waitForURL((url) => !/\/login/.test(url.toString()), { timeout: 30_000 });

  await context.storageState({ path: STORAGE_PATH });
  await browser.close();
};
