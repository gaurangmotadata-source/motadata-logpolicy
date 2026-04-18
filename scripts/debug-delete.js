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

  const id1 = await pom.findPolicyIdByName(payload.name);
  console.log('id before delete:', id1);

  await pom.deletePolicy(payload.name);
  console.log('delete done');

  // Dump the policy record after delete.
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem('auth.token')).access_token);
  const filter = JSON.stringify({ 'key': 'policy.type', 'value': ['Log'], 'entity.count': 'yes' });
  const data = await page.evaluate(async ({ f, t }) => {
    const r = await fetch(`/api/v1/settings/event-policies?filter=${encodeURIComponent(f)}&_=${Date.now()}`, {
      credentials: 'include', cache: 'no-store',
      headers: { Authorization: `Bearer ${t}` },
    });
    return r.json();
  }, { f: filter, t: token });
  const m = (data?.result || []).find((p) => p['policy.name'] === payload.name);
  console.log('after delete, record:', m);

  // Try fetching the policy by id directly.
  const one = await page.evaluate(async ({ i, t }) => {
    const r = await fetch(`/api/v1/settings/event-policies/${i}?_=${Date.now()}`, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${t}` },
    });
    return { status: r.status, text: (await r.text()).slice(0, 300) };
  }, { i: id1, t: token });
  console.log('GET by id after delete:', one);

  await browser.close();
})();
