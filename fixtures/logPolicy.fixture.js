/**
 * Module fixture for Log Policy tests.
 *
 * Yields a factory-built payload and a `markCreated()` flag. When the test
 * marks the policy as created, fixture teardown soft-deletes it via the API
 * (`DELETE /api/v1/settings/event-policies/{id}`). Teardown is idempotent:
 * if the test already deleted the policy itself, the cleanup quietly no-ops.
 */

const { test: dataTest, expect } = require('./data.fixture');
const { buildLogPolicy } = require('../data/factories/logPolicyFactory');
const { LogPolicyPage } = require('../pages/LogPolicyPage');

exports.test = dataTest.extend({
  logPolicy: async ({ loggedInPage }, use) => {
    const payload = buildLogPolicy();

    let created = false;
    const markCreated = () => { created = true; };

    await use({ payload, markCreated });

    if (!created) return;
    try {
      const policyPage = new LogPolicyPage(loggedInPage);
      const id = await policyPage.findPolicyIdByName(payload.name);
      if (id != null) await policyPage.deletePolicy(payload.name);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`[cleanup] failed to delete log policy "${payload.name}":`, err.message);
    }
  },
});

exports.expect = expect;
