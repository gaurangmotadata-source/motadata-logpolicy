// @ts-check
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

  // Expand panels (mirroring POM logic).
  const headingIds = ['set-alert-message', 'notify-team-message', 'take-action-message'];
  for (const id of headingIds) {
    const arrow = page.locator(
      `xpath=//*[@id="${id}"]/ancestor::div[contains(@class,"row")][1]//*[contains(@class,"toggleArrow")]`,
    );
    if (await arrow.count()) {
      await arrow.first().click({ force: true });
      await page.waitForTimeout(300);
    }
  }
  await page.waitForTimeout(500);

  // Fill form to the same point as the Take Action test.
  await page.locator('input#policy-name').first().fill(`smoke-${Date.now()}`);
  const pick = async (placeholder, value) => {
    await page.locator(`input[placeholder="${placeholder}"]`).first().click({ force: true });
    await page.waitForTimeout(300);
    await page.locator('.ant-dropdown-menu-item:visible', { hasText: value }).first().click();
    await page.waitForTimeout(250);
  };
  await pick('Select Counter', 'message');
  await pick('Select Aggr.', 'Count');
  await pick('Select Operator.', 'Contains');
  await page.locator('input[placeholder="Value"]').first().fill('error');
  await page.locator('.ant-radio-button-wrapper', { hasText: 'Real Time' }).first().click();
  await page.locator('textarea[placeholder="Message"]').first().fill('msg');

  // Now try to pick Ping via the label-scoped locator.
  const actions = page
    .locator('.ant-form-item', {
      has: page.locator('label:has-text("Select Actions to Trigger")'),
    })
    .locator('input[placeholder="Select"]')
    .first();
  console.log('actions match count:', await actions.count());
  await actions.scrollIntoViewIfNeeded();
  await actions.click({ force: true });
  await page.waitForTimeout(800);
  const opts = await page.locator('.ant-dropdown-menu-item:visible').allTextContents();
  console.log('Options:', opts.slice(0, 5));
  await page.screenshot({ path: 'scripts/after-actions-click.png', fullPage: true });

  await browser.close();
})();
