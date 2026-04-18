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

  // Expand Notify Team panel
  const arrows = page.locator('.toggleArrow');
  const n = await arrows.count();
  for (let i = 0; i < n; i++) {
    await arrows.nth(i).click({ force: true }).catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(500);

  const notify = page.locator('input[placeholder*="@User or Email"]').first();
  await notify.scrollIntoViewIfNeeded();
  await notify.click();
  await notify.fill('manish.bhangale@motadata.com');
  await notify.press('Enter');
  await page.waitForTimeout(800);

  // Inspect the DOM around the notify input after commit.
  const parentHtml = await notify.evaluate((el) => {
    const parent = el.closest('.ant-form-item') || el.parentElement.parentElement.parentElement;
    return parent ? parent.outerHTML.slice(0, 4000) : '';
  });
  console.log(parentHtml);

  await browser.close();
})();
