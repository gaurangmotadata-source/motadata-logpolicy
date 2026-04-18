// @ts-check
const { chromium } = require('@playwright/test');
const { LogPolicyPage } = require('../pages/LogPolicyPage');
const { buildLogPolicy } = require('../data/factories/logPolicyFactory');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    viewport: { width: 1600, height: 1000 },
  });
  const page = await ctx.newPage();
  const pom = new LogPolicyPage(page);
  const payload = { ...buildLogPolicy(), actionsToTrigger: 'Ping' };
  console.log('Payload:', payload);

  try {
    await pom.createLogPolicy(payload);
    console.log('Created.');
  } catch (e) {
    console.log('FAIL:', e.message);
    await page.screenshot({ path: 'scripts/trace-ping-full-fail.png', fullPage: true });
  }

  await browser.close();
})();
