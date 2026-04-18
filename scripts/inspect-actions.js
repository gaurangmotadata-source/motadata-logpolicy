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

  // Expand all panels.
  const arrows = page.locator('.toggleArrow');
  for (let i = 0; i < await arrows.count(); i++) {
    await arrows.nth(i).click({ force: true }).catch(() => {});
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(500);

  // Look for "Take Action" / any toggle near "Select Actions to Trigger".
  const takeAction = await page.locator('text=/take.*action/i').allTextContents();
  console.log('Take Action hits:', takeAction);

  // Find all labels now visible.
  const labels = await page.locator('label:visible, h5:visible, .ant-form-item-label:visible')
    .evaluateAll((els) => [...new Set(els.map((el) => (el.textContent || '').trim()).filter(Boolean))]);
  console.log('Visible labels/headings:', labels);

  // Open "Select Actions to Trigger" if present.
  const actionsTrigger = page.locator('.ant-form-item')
    .filter({ has: page.locator('label:has-text("Select Actions to Trigger")') })
    .locator('input[placeholder="Select"]')
    .first();
  if (await actionsTrigger.count()) {
    await actionsTrigger.scrollIntoViewIfNeeded();
    await actionsTrigger.click({ force: true });
    await page.waitForTimeout(600);
    const items = await page.locator('.ant-dropdown-menu-item:visible')
      .evaluateAll((els) => els.map((el) => (el.textContent || '').trim()));
    console.log('ACTION OPTIONS:', items);
  } else {
    console.log('Actions trigger not found — checking for a "Take Action" toggle instead.');
    const toggles = await page.locator('.ant-switch:visible').evaluateAll((els) =>
      els.map((el) => ({
        text: (el.textContent || '').trim(),
        ariaChecked: el.getAttribute('aria-checked'),
        className: el.getAttribute('class'),
      })),
    );
    console.log('SWITCHES:', toggles);
  }

  await browser.close();
})();
