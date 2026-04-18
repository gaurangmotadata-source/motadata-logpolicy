// @ts-check
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('https://172.16.15.209/');
  await page.waitForLoadState('networkidle');

  const inputs = await page.locator('input').evaluateAll((els) =>
    els.map((el) => ({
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
      text: (el.textContent || '').trim(),
      type: el.getAttribute('type'),
      dataTestid: el.getAttribute('data-testid'),
    })),
  );

  console.log('URL:', page.url());
  console.log('INPUTS:', JSON.stringify(inputs, null, 2));
  console.log('BUTTONS:', JSON.stringify(buttons, null, 2));

  await browser.close();
})();
