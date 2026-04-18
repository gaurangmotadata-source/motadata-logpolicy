/**
 * Thin Playwright APIRequestContext wrapper for test setup/teardown by API.
 *
 * Uses the same storageState as UI tests so auth cookies/CSRF carry over.
 * Individual module fixtures import this when an API endpoint is available
 * for their entity; until then they fall back to UI cleanup.
 *
 * TODO(api): confirm base API path prefix (e.g., /api/v1 vs /api) and any
 * CSRF / bearer-token requirements for non-GET requests.
 */

const { request } = require('@playwright/test');

const BASE_URL = process.env.PORTAL_BASE_URL ?? 'https://172.16.15.209';
const STORAGE_STATE = '.auth/user.json';

async function createApiClient() {
  return request.newContext({
    baseURL: BASE_URL,
    storageState: STORAGE_STATE,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: {
      Accept: 'application/json',
    },
  });
}

module.exports = { createApiClient };
