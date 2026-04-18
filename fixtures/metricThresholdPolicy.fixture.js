/**
 * Module fixture for Metric Threshold Policy tests.
 *
 * Provides a `metricThresholdPolicy` fixture: the payload is built from the
 * factory and handed to the test; the test is responsible for the create
 * action (since we may be verifying UI-driven creation). Cleanup always runs
 * in afterEach via API when available, UI fallback otherwise.
 *
 * TODO(api): Confirm whether the portal exposes a REST endpoint for metric
 * policies (e.g., DELETE /api/policies/metric/{id}). Until confirmed, the
 * teardown falls back to a UI-driven delete through the Page Object.
 */

const { test: dataTest, expect } = require('./data.fixture');
const { buildMetricThresholdPolicy } = require('../data/factories/metricThresholdPolicyFactory');
const { MetricThresholdPolicyPage } = require('../pages/MetricThresholdPolicyPage');
// const { createApiClient } = require('../data/api-client'); // TODO(api): enable once endpoint confirmed.

exports.test = dataTest.extend({
  /**
   * Yields a metric-threshold-policy payload (not yet persisted).
   * Tests perform the creation themselves (UI-under-test).
   * Teardown removes the policy by name via the UI.
   */
  metricThresholdPolicy: async ({ loggedInPage }, use) => {
    const payload = buildMetricThresholdPolicy();

    let created = false;
    const markCreated = () => { created = true; };

    try {
      await use({ payload, markCreated });
    } finally {
      // UI fallback cleanup. TODO(api): switch to DELETE /api/policies/metric/{id} once known.
      if (created) {
        try {
          const policyPage = new MetricThresholdPolicyPage(loggedInPage);
          await policyPage.goto();
          await policyPage.deletePolicy(payload.name);
        } catch (err) {
          // Do not mask a test failure; log distinctly.
          // eslint-disable-next-line no-console
          console.warn(`[cleanup] failed to delete metric policy "${payload.name}":`, err.message);
        }
      }
    }
  },
});

exports.expect = expect;
