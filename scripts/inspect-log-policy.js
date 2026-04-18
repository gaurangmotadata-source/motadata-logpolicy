// @ts-check
/**
 * Dumps the /policies/log/create page DOM so we can replace TODO(selector)
 * placeholders in LogPolicyPage.js with real locators.
 */
const { chromium } = require('@playwright/test');
const fs = require('fs');

(async () => {
  const storage = '.auth/user.json';
  if (!fs.existsSync(storage)) {
    console.error('Missing .auth/user.json — run `npm test` once to generate it.');
    process.exit(1);
  }

  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    baseURL: 'https://172.16.15.209',
    storageState: storage,
    ignoreHTTPSErrors: true,
  });
  const page = await ctx.newPage();

  await page.goto('/settings/policy-settings/policies/log/create');
  await page.waitForLoadState('networkidle');
  // SPA render is delayed — wait until the "Loading..." heading disappears.
  await page.waitForFunction(
    () => !/Loading/i.test(document.body.innerText.slice(0, 200)),
    { timeout: 30_000 },
  ).catch(() => {});
  await page.waitForTimeout(2000);
  // Scroll all scroll containers to bottom to reveal lazy-rendered fields.
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    document.querySelectorAll('*').forEach((el) => { el.scrollTop = el.scrollHeight; });
  });
  await page.waitForTimeout(1500);

  // Expand all collapsed sections (Notify Team, Set Alert Message, etc.)
  const arrows = page.locator('.toggleArrow');
  const n = await arrows.count();
  for (let i = 0; i < n; i++) {
    await arrows.nth(i).click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1000);

  console.log('URL:', page.url());
  console.log('TITLE:', await page.title());

  const inputs = await page.locator('input, textarea').evaluateAll((els) =>
    els.map((el) => ({
      tag: el.tagName.toLowerCase(),
      type: el.getAttribute('type'),
      name: el.getAttribute('name'),
      id: el.getAttribute('id'),
      placeholder: el.getAttribute('placeholder'),
      ariaLabel: el.getAttribute('aria-label'),
      dataTestid: el.getAttribute('data-testid'),
      className: el.getAttribute('class'),
    })),
  );
  const buttons = await page.locator('button, [role="button"]').evaluateAll((els) =>
    els.map((el) => ({
      text: (el.textContent || '').trim().slice(0, 60),
      type: el.getAttribute('type'),
      dataTestid: el.getAttribute('data-testid'),
      className: el.getAttribute('class'),
    })),
  );
  const labels = await page.locator('label').evaluateAll((els) =>
    els.map((el) => ({
      text: (el.textContent || '').trim().slice(0, 80),
      htmlFor: el.getAttribute('for'),
      className: el.getAttribute('class'),
    })),
  );
  const headings = await page.locator('h1, h2, h3, h4, [role="heading"]').evaluateAll((els) =>
    els.map((el) => ({
      tag: el.tagName.toLowerCase(),
      text: (el.textContent || '').trim().slice(0, 80),
    })),
  );
  const sectionsText = await page.locator('.ant-collapse-header, .panel-title, legend, fieldset > legend').evaluateAll((els) =>
    els.map((el) => (el.textContent || '').trim().slice(0, 80)),
  );

  const dump = { inputs, buttons, labels, headings, sectionsText };
  fs.writeFileSync('scripts/log-policy-dom.json', JSON.stringify(dump, null, 2));
  console.log('Wrote scripts/log-policy-dom.json');

  // Also grab the raw form HTML for deeper inspection.
  const formHtml = await page.locator('form, .ant-form, main, #app').first().innerHTML().catch(() => '');
  fs.writeFileSync('scripts/log-policy-form.html', formHtml);
  console.log('Wrote scripts/log-policy-form.html');

  await browser.close();
})();
