const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

/**
 * Page Object for the Metric Threshold Policy screen.
 *
 * Navigation (per docs): Menu -> Settings -> Policy Settings -> Metric/Log/Flow Policy.
 *
 * NOTE: All selectors below are BEST-GUESS from the public documentation
 * (https://docs.motadata.com/.../basic-policies/metric-policy). The live
 * portal has not been explored yet. Every locator marked with `TODO(selector)`
 * must be confirmed against the real DOM before this POM is relied upon.
 */
class MetricThresholdPolicyPage extends BasePage {
  constructor(page) {
    super(page);

    // TODO(selector): confirm exact URL path once portal is explored.
    // Docs show it under Settings > Policy Settings > Metric/Log/Flow Policy.
    this.urlPath = '/settings/policy-settings/metric-policy';

    // TODO(selector): confirm heading text; docs page title is "Metric Policy".
    this.header = page.getByRole('heading', { name: /metric.*policy/i });

    // TODO(selector): confirm "Create / New / Add Policy" button label.
    this.createButton = page.getByRole('button', { name: /create|new|add.*polic/i });

    // --- Form fields on the create/edit drawer or page ---
    // TODO(selector): all field labels below are guessed from doc screenshots.
    this.nameInput = page.getByLabel(/policy name|name/i);
    this.descriptionInput = page.getByLabel(/description/i);

    // Threshold vs Baseline tab. Default scenario uses Threshold.
    this.thresholdTab = page.getByRole('tab', { name: /threshold/i });
    this.baselineTab = page.getByRole('tab', { name: /baseline/i });

    // Metric / monitor / severity controls — exact control type unknown
    // (probably custom dropdowns). TODO(selector): confirm.
    this.monitorTypeSelect = page.getByLabel(/monitor type/i);
    this.metricSelect = page.getByLabel(/^metric$/i);
    this.operatorSelect = page.getByLabel(/operator|condition/i);
    this.thresholdValueInput = page.getByLabel(/threshold.*value|value/i);
    this.severitySelect = page.getByLabel(/severity/i);

    // Save / Cancel
    this.saveButton = page.getByRole('button', { name: /^save|create$/i });
    this.cancelButton = page.getByRole('button', { name: /cancel/i });

    // Toast / confirmation — TODO(selector): confirm toast container.
    this.toast = page.locator('[class*="toast"], [class*="notification"]').first();

    // List / grid
    // TODO(selector): confirm row locator strategy (data-testid, grid role, etc.)
    this.policyList = page.getByRole('table');
  }

  async goto() {
    await this.page.goto(this.urlPath);
    await this.waitForReady();
    await expect(this.header).toBeVisible();
  }

  /**
   * Create a metric threshold policy from a factory-built payload.
   * @param {object} policy
   */
  async createThresholdPolicy(policy) {
    await this.createButton.click();
    await this.thresholdTab.click();

    await this.nameInput.fill(policy.name);
    if (policy.description) {
      await this.descriptionInput.fill(policy.description);
    }

    // TODO(selector): these dropdowns may not be native <select>; likely
    // require click-to-open + option click. Update once confirmed.
    await this.monitorTypeSelect.click();
    await this.page.getByRole('option', { name: policy.monitorType }).click();

    await this.metricSelect.click();
    await this.page.getByRole('option', { name: policy.metric }).click();

    await this.operatorSelect.click();
    await this.page.getByRole('option', { name: policy.operator }).click();

    await this.thresholdValueInput.fill(String(policy.thresholdValue));

    await this.severitySelect.click();
    await this.page.getByRole('option', { name: policy.severity }).click();

    await this.saveButton.click();
  }

  async editPolicy(name, updates) {
    await this.rowByName(name).getByRole('button', { name: /edit/i }).click();
    if (updates.thresholdValue !== undefined) {
      await this.thresholdValueInput.fill(String(updates.thresholdValue));
    }
    await this.saveButton.click();
  }

  async deletePolicy(name) {
    await this.rowByName(name).getByRole('button', { name: /delete/i }).click();
    // TODO(selector): confirm the delete-confirm dialog's button label.
    await this.page.getByRole('button', { name: /confirm|yes|delete/i }).click();
  }

  /**
   * Locate a policy row by its visible name.
   * TODO(selector): replace with a stable rowByText util or data-testid lookup.
   */
  rowByName(name) {
    return this.page.getByRole('row', { name: new RegExp(name, 'i') });
  }

  async expectPolicyVisible(name) {
    await expect(this.rowByName(name)).toBeVisible();
  }
}

module.exports = { MetricThresholdPolicyPage };
