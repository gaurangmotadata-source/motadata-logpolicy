// @ts-check
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto('/settings/policy-settings/policies/log/create');
  await page.locator('h1:has-text("Loading")').waitFor({ state: 'hidden' }).catch(() => {});
  await page.waitForTimeout(1500);

  const arrows = await page.locator('.toggleArrow').evaluateAll((els) =>
    els.map((el, i) => {
      const parent = el.parentElement;
      const heading = parent?.querySelector('h5')?.id ?? parent?.querySelector('h5')?.textContent?.trim() ?? null;
      return { index: i, id: el.id || null, nearH5: heading };
    }),
  );
  console.log(JSON.stringify(arrows, null, 2));

  await browser.close();
})();
