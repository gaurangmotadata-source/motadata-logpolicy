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
  const payload = buildLogPolicy();
  await pom.createLogPolicy(payload);
  await pom.expectCreateSuccess();
  console.log('Created:', payload.name);

  await page.waitForLoadState('networkidle');

  // Look for a search field to filter to our row.
  const searchBoxes = await page.locator('input[placeholder*="Search" i]').evaluateAll((els) =>
    els.map((el) => ({ placeholder: el.getAttribute('placeholder') })),
  );
  console.log('Search boxes:', searchBoxes);

  // Try typing the name into the first search box and see if row filters.
  if (searchBoxes.length) {
    const q = page.locator('input[placeholder*="Search" i]').first();
    await q.fill(payload.name);
    await q.press('Enter');
    await page.waitForTimeout(2000);
  }

  // Dump all table rows text + action buttons.
  const rows = await page.locator('tr').evaluateAll((els) =>
    els.map((el, i) => ({
      index: i,
      text: (el.textContent || '').trim().slice(0, 120),
    })),
  );
  console.log('Rows (first 6):');
  rows.slice(0, 6).forEach((r) => console.log(JSON.stringify(r)));

  // Find the matching row's action icons — usually on hover.
  const matchRow = page.locator('tr', { hasText: payload.name }).first();
  if (await matchRow.count()) {
    await matchRow.hover().catch(() => {});
    await page.waitForTimeout(500);
    const icons = await matchRow.locator('i.anticon, .cursor-pointer, button, [role="button"]').evaluateAll((els) =>
      els.map((el) => ({
        tag: el.tagName.toLowerCase(),
        title: el.getAttribute('title'),
        ariaLabel: el.getAttribute('aria-label'),
        dataTestid: el.getAttribute('data-testid'),
        icon: el.querySelector('svg')?.getAttribute('data-icon') ?? null,
        className: (el.getAttribute('class') || '').slice(0, 100),
      })),
    );
    console.log('MATCHED ROW ICONS:', JSON.stringify(icons, null, 2));
  } else {
    console.log('Matched row not found!');
  }

  await browser.close();
})();
