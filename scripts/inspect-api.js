// @ts-check
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    viewport: { width: 1600, height: 1000 },
  });
  const page = await ctx.newPage();

  const reqs = [];
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('event-polic')) {
      const h = r.headers();
      console.log('REQ HEADERS for', r.method(), u);
      console.log(JSON.stringify(h, null, 2));
    }
  });

  await page.goto('/settings/policy-settings/log');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  console.log('REQS:');
  reqs.slice(0, 30).forEach((r) => console.log(r));

  await browser.close();
})();
