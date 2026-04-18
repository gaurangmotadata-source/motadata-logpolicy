const { test, expect } = require('../../fixtures/metricThresholdPolicy.fixture');
const { MetricThresholdPolicyPage } = require('../../pages/MetricThresholdPolicyPage');

test.describe('Metric Threshold Policy: create', () => {
  test('user can create a metric threshold policy with default settings', async ({
    loggedInPage,
    metricThresholdPolicy,
  }) => {
    const policyPage = new MetricThresholdPolicyPage(loggedInPage);
    await policyPage.goto();

    await policyPage.createThresholdPolicy(metricThresholdPolicy.payload);
    metricThresholdPolicy.markCreated();

    // TODO(assertion): confirm the real success signal. Docs imply a toast
    // like "Policy created successfully" plus the row appearing in the list.
    await expect(policyPage.toast).toContainText(/created|success/i);
    await policyPage.expectPolicyVisible(metricThresholdPolicy.payload.name);
  });
});
