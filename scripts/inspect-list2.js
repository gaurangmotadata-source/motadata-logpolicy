// @ts-check
const { chromium } = require('@playwright/test');
const { LogPolicyPage } = require('../pages/LogPolicyPage');
const { buildLogPolicy } = require('../data/factories/logPolicyFactory');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    viewport: { width: 1600, height: 1000 },
  });
  const page = await ctx.newPage();
  const pom = new LogPolicyPage(page);
  const payload = buildLogPolicy();
  await pom.createLogPolicy(payload);
  await pom.expectCreateSuccess();
  console.log('Created:', payload.name);
  await page.waitForLoadState('networkidle');

  // Capture list-fetch API calls.
  page.on('request', (r) => {
    const url = r.url();
    if (url.includes('polic') || url.includes('rule')) console.log('REQ:', r.method(), url);
  });

  // Look at any Search/filter inputs at top.
  const filters = await page.locator('input, .ant-select').evaluateAll((els) =>
    els.slice(0, 20).map((el) => ({
      tag: el.tagName.toLowerCase(),
      placeholder: el.getAttribute ? el.getAttribute('placeholder') : null,
      className: (el.getAttribute?.('class') || '').slice(0, 60),
    })),
  );
  console.log('Top inputs:', JSON.stringify(filters, null, 2));

  // Try clicking Policy Name header twice to sort descending (most recent first).
  const nameHeader = page.locator('th:has-text("Policy Name")').first();
  if (await nameHeader.count()) {
    await nameHeader.click();
    await page.waitForTimeout(500);
    await nameHeader.click();
    await page.waitForTimeout(1000);
  }

  const match = page.locator('tr', { hasText: payload.name }).first();
  console.log('Match after sort?', await match.count());

  // Pagination check.
  const pageNumbers = await page.locator('.ant-pagination-item').allTextContents().catch(() => []);
  console.log('Pages:', pageNumbers);

  await browser.close();
})();
