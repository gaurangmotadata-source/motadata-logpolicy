// @ts-check
// Walks the Log Policy create form end-to-end, screenshotting at key steps,
// and logs any validation errors that surface after submit.
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    viewport: { width: 1600, height: 1000 },
  });
  const page = await ctx.newPage();
  await page.goto('/settings/policy-settings/policies/log/create');
  await page.waitForLoadState('networkidle');
  await page.locator('h1:has-text("Loading")').waitFor({ state: 'hidden' }).catch(() => {});
  await page.waitForTimeout(1500);

  const pick = async (placeholder, value) => {
    await page.locator(`input[placeholder="${placeholder}"]`).first().click();
    await page.waitForTimeout(400);
    await page.locator('.ant-dropdown-menu-item:visible', { hasText: value }).first().click();
    await page.waitForTimeout(300);
  };

  await page.locator('input#policy-name').first().fill(`smoke-${Date.now()}`);
  await pick('Select Counter', 'message');
  await pick('Select Aggr.', 'Count');
  await pick('Select Operator.', 'Contains');
  await page.locator('input[placeholder="Value"]').first().fill('error');

  // Real Time radio
  await page.locator('.ant-radio-button-wrapper', { hasText: 'Real Time' }).first().click();

  // Severity Major default — leave as is.

  await page.screenshot({ path: 'scripts/before-submit.png', fullPage: true });

  await page.getByRole('button', { name: /^create\s*policy$/i }).click();
  await page.waitForTimeout(3000);

  await page.screenshot({ path: 'scripts/after-submit.png', fullPage: true });

  // Dump any inline errors + toasts.
  const errors = await page.locator('.ant-form-explain:visible').allTextContents();
  const notices = await page.locator('.ant-message-notice, .ant-notification-notice, [class*="notif"], [class*="toast"]').allTextContents();
  console.log('FORM ERRORS:', errors);
  console.log('NOTICES:', notices);
  console.log('URL:', page.url());

  await browser.close();
})();
