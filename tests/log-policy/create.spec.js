const { test, expect } = require('../../fixtures/logPolicy.fixture');
const { LogPolicyPage } = require('../../pages/LogPolicyPage');

// Demo pacing — the user asked for 20s pauses between major steps so that a
// human watching a headed run can follow along. In a CI pipeline set
// DEMO_MODE=0 to skip these pauses.
const DEMO_PAUSE_MS = process.env.DEMO_MODE === '0' ? 0 : 5_000;
const pause = (page) => page.waitForTimeout(DEMO_PAUSE_MS);

test.describe('Log Policy', () => {
  test('log policy creation with default fields', async ({ loggedInPage, logPolicy }) => {
    const policyPage = new LogPolicyPage(loggedInPage);

    await policyPage.gotoCreate();
    await pause(loggedInPage);

    logPolicy.markCreated();
    await policyPage.fillLogPolicyForm(logPolicy.payload);
    await pause(loggedInPage);

    await policyPage.submit();
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);
  });

  test('log policy creation with severity set to Critical', async ({
    loggedInPage,
    logPolicy,
  }) => {
    const policyPage = new LogPolicyPage(loggedInPage);
    const payload = { ...logPolicy.payload, severity: 'Critical' };

    await policyPage.gotoCreate();
    await pause(loggedInPage);

    logPolicy.markCreated();
    await policyPage.fillLogPolicyForm(payload);
    await pause(loggedInPage);

    await policyPage.submit();
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);
  });

  test('log policy creation with email recipient in Notify', async ({
    loggedInPage,
    logPolicy,
  }) => {
    const policyPage = new LogPolicyPage(loggedInPage);
    const payload = { ...logPolicy.payload, notify: 'manish.bhangale@motadata.com' };

    await policyPage.gotoCreate();
    await pause(loggedInPage);

    logPolicy.markCreated();
    await policyPage.fillLogPolicyForm(payload);
    await pause(loggedInPage);

    await policyPage.submit();
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);
  });

  test('log policy creation with Teams integration recipient in Notify', async ({
    loggedInPage,
    logPolicy,
  }) => {
    const policyPage = new LogPolicyPage(loggedInPage);
    const payload = { ...logPolicy.payload, notify: '/teams-integration' };

    await policyPage.gotoCreate();
    await pause(loggedInPage);

    logPolicy.markCreated();
    await policyPage.fillLogPolicyForm(payload);
    await pause(loggedInPage);

    await policyPage.submit();
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);
  });

  test('log policy creation with Take Action set to Ping', async ({
    loggedInPage,
    logPolicy,
  }) => {
    const policyPage = new LogPolicyPage(loggedInPage);
    const payload = { ...logPolicy.payload, actionsToTrigger: 'Ping' };

    await policyPage.gotoCreate();
    await pause(loggedInPage);

    logPolicy.markCreated();
    await policyPage.fillLogPolicyForm(payload);
    await pause(loggedInPage);

    await policyPage.submit();
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);
  });

  test('user can delete a log policy they created', async ({ loggedInPage, logPolicy }) => {
    const policyPage = new LogPolicyPage(loggedInPage);

    logPolicy.markCreated();
    await policyPage.createLogPolicy(logPolicy.payload);
    await policyPage.expectCreateSuccess();
    await pause(loggedInPage);

    await policyPage.deletePolicy(logPolicy.payload.name);
    await pause(loggedInPage);

    await expect
      .poll(() => policyPage.findPolicyIdByName(logPolicy.payload.name), { timeout: 15_000 })
      .toBeNull();
  });
});
