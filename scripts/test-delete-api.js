// @ts-check
const { chromium, request } = require('@playwright/test');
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

  const token = await page.evaluate(() => {
    const raw = localStorage.getItem('auth.token');
    if (!raw) return null;
    try { return JSON.parse(raw).access_token; } catch { return null; }
  });
  console.log('token?', token?.slice(0, 30));

  const filter = JSON.stringify({ 'key': 'policy.type', 'value': ['Log'], 'entity.count': 'yes' });
  const body = await page.evaluate(async ({ f, t }) => {
    const r = await fetch(`/api/v1/settings/event-policies?filter=${encodeURIComponent(f)}`, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' },
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: r.status, text: text.slice(0, 300), json };
  }, { f: filter, t: token });
  console.log('list status:', body.status);
  console.log('text:', body.text);
  const data = body.json;
  console.log('top keys:', data ? Object.keys(data).slice(0, 10) : null);
  const arr = Array.isArray(data) ? data : (data?.data || data?.objects || data?.result || []);
  console.log('items:', arr.length);
  if (arr[0]) console.log('first keys:', Object.keys(arr[0]).slice(0, 15));
  const match = arr.find((p) => p['policy.name'] === payload.name);
  console.log('match:', match ? { id: match.id || match._id, name: match.name } : null);

  if (match) {
    const id = match.id || match._id;
    const del = await page.evaluate(async ({ i, t }) => {
      const r = await fetch(`/api/v1/settings/event-policies/${i}`, {
        method: 'DELETE', credentials: 'include',
        headers: { Authorization: `Bearer ${t}` },
      });
      return { status: r.status, text: await r.text().catch(() => '') };
    }, { i: id, t: token });
    console.log('DELETE:', del);
  }

  await browser.close();
})();
