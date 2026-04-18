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

  // Click Create Policy with name empty — fill counter+agg+op first so only
  // the name is missing.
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

  await page.getByRole('button', { name: /^create\s*policy$/i }).click();
  await page.waitForTimeout(2000);

  const errors = await page.locator(':is(.ant-form-explain, .has-error, [class*="error"], [class*="invalid"]):visible')
    .evaluateAll((els) =>
      els.map((el) => ({
        tag: el.tagName.toLowerCase(),
        className: (el.getAttribute('class') || '').slice(0, 80),
        text: (el.textContent || '').trim().slice(0, 100),
      })).filter((o) => o.text),
    );
  console.log('ERRORS:', JSON.stringify(errors, null, 2));
  console.log('URL:', page.url());

  await browser.close();
})();
