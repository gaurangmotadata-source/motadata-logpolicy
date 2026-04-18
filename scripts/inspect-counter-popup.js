// @ts-check
const { chromium } = require('@playwright/test');
const fs = require('fs');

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

  // Click the Counter trigger.
  await page.locator('[placeholder="Select Counter"]').first().click();
  await page.waitForTimeout(1500);

  // Dump any visible popup/menu.
  const popups = await page.locator('.v-popover-container, .tippy-popper, .ant-select-dropdown, [class*="popover"], [class*="dropdown"]')
    .evaluateAll((els) =>
      els
        .filter((el) => el.offsetHeight > 0)
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          className: el.getAttribute('class'),
          text: (el.textContent || '').trim().slice(0, 300),
          childCount: el.children.length,
        })),
    );
  console.log(JSON.stringify(popups, null, 2));

  const html = await page.locator('body').innerHTML();
  fs.writeFileSync('scripts/counter-popup.html', html);
  await browser.close();
})();
