// @ts-check
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
  });
  const page = await ctx.newPage();
  await page.goto('/settings/policy-settings/policies/log/create');
  await page.waitForLoadState('networkidle');
  await page.locator('h1:has-text("Loading")').waitFor({ state: 'hidden' }).catch(() => {});
  await page.waitForTimeout(2000);

  async function optionsFor(placeholder) {
    await page.locator(`[placeholder="${placeholder}"]`).first().click();
    await page.waitForTimeout(600);
    const items = await page.locator('.ant-dropdown-menu-item:visible').evaluateAll((els) =>
      els.map((el) => (el.textContent || '').trim()),
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    return items;
  }

  // Pick Counter first (required for agg/op to populate)
  await page.locator('[placeholder="Select Counter"]').first().click();
  await page.waitForTimeout(500);
  await page.locator('.ant-dropdown-menu-item:visible', { hasText: 'message' }).first().click();
  await page.waitForTimeout(1000);

  for (const p of ['Select Aggr.', 'Select Operator.']) {
    const items = await optionsFor(p);
    console.log(`\n[${p}] (${items.length}):`);
    console.log(items.join(' | '));
  }

  await browser.close();
})();
