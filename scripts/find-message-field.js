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
  await page.waitForTimeout(1500);

  // Expand all toggleArrows
  const arrows = page.locator('.toggleArrow');
  const n = await arrows.count();
  for (let i = 0; i < n; i++) {
    await arrows.nth(i).click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(800);

  // Find any element whose placeholder or aria-label or nearby text mentions Message
  const hits = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('*').forEach((el) => {
      const ph = el.getAttribute && el.getAttribute('placeholder');
      const al = el.getAttribute && el.getAttribute('aria-label');
      if ((ph && /message/i.test(ph)) || (al && /message/i.test(al))) {
        out.push({
          tag: el.tagName.toLowerCase(),
          placeholder: ph,
          ariaLabel: al,
          className: (el.getAttribute('class') || '').slice(0, 80),
          visible: el.getClientRects().length > 0 && (el.offsetWidth + el.offsetHeight) > 0,
        });
      }
    });
    return out;
  });
  console.log(JSON.stringify(hits, null, 2));

  await browser.close();
})();
