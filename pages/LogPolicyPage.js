const { BasePage } = require('./BasePage');
const { expect } = require('@playwright/test');

/**
 * Page Object for the Log Policy create screen.
 * URL: /settings/policy-settings/policies/log/create
 *
 * DOM reality (Ant Design + Vue + custom v-popover):
 *   - Custom dropdowns use a read-only `input[placeholder="..."]` trigger;
 *     options render as `.ant-dropdown-menu-item` in a body-level menu.
 *   - Aggregation/Operator options populate only after Counter is selected.
 *   - Severity, Alert Type, and Scheduler Type are radio groups.
 *   - Form labels lack `for=`, and label text is nested in a child `<div>` —
 *     so `getByLabel` does not work. Scope via `.ant-form-item:has(label…)`.
 *   - Set Alert Message, Notify Team, and Take Action are collapsible panels;
 *     `_expandAllPanels` opens them once at `gotoCreate`.
 */
class LogPolicyPage extends BasePage {
  constructor(page) {
    super(page);

    // Post-submit redirect lands on /settings/policy-settings/log.
    this.listUrlPath = '/settings/policy-settings/log';
    this.createUrlPath = '/settings/policy-settings/policies/log/create';

    this.createFormHeading = page.getByRole('heading', { name: /^\s*create\s*policy\s*$/i });

    // --- Text inputs ---
    this.nameInput = page.locator('input#policy-name').first();
    this.tagInput = this._formItemInput('Tag');
    this.valueInput = page.locator('input[placeholder="Value"]').first();
    this.resultByInput = page.locator('input[placeholder="Result By"]').first();
    this.subjectInput = page.locator('input[placeholder="Subject"]').first();
    this.messageInput = page.locator('textarea[placeholder="Message"]').first();
    this.notifyInput = page.locator('input[placeholder*="@User or Email"]').first();
    this.startDateInput = page.locator('.ant-calendar-picker-input').first();

    // --- Custom dropdown triggers ---
    this.counterTrigger = page.locator('input[placeholder="Select Counter"]').first();
    this.aggregationTrigger = page.locator('input[placeholder="Select Aggr."]').first();
    this.operatorTrigger = page.locator('input[placeholder="Select Operator."]').first();
    this.sourceFilterTrigger = page.locator('input[placeholder="Everywhere"]').first();
    this.sourceTrigger = this._formItem('Source').locator('input[placeholder="Select"]').first();
    this.hoursTrigger = this._formItem('Hours').locator('input[placeholder="Select"]').first();
    // Take Action's dropdown is anchored on the chevron icon, not the inner
    // readonly input (clicks on that input are swallowed by the v-popover).
    this.actionsTrigger = this._formItem('Select Actions to Trigger')
      .locator('.dropdown-icon')
      .first();

    // --- Radio groups ---
    this.alertTypeRadio = this._formItem('Alert Type').locator('.ant-radio-group').first();
    this.schedulerTypeRadio = this._formItem('Scheduler Type').locator('.ant-radio-group').first();
    this.severityRadio = this._formItem('Severity').locator('.ant-radio-group').first();

    // --- Switches ---
    this.suppressActionToggle = this._formItem('Suppress Action').locator('.ant-switch').first();
    this.playSoundToggle = this._formItem('Play Sound').locator('.ant-switch').first();

    // --- Form controls ---
    this.createPolicyButton = page.getByRole('button', { name: /^create\s*policy$/i });
  }

  // ---------- Locator helpers ----------

  /**
   * Returns the .ant-form-item whose label text contains `labelText`.
   * Uses has-text because the label's visible text is nested in a child <div>.
   */
  _formItem(labelText) {
    return this.page.locator('.ant-form-item', {
      has: this.page.locator(`label:has-text("${labelText}")`),
    });
  }

  _formItemInput(labelText) {
    return this._formItem(labelText).locator('input').first();
  }

  // ---------- Navigation ----------

  async gotoCreate() {
    await this.page.goto(this.createUrlPath);
    await this._waitForSpa();
    await expect(this.createFormHeading).toBeVisible();
    await expect(this.nameInput).toBeVisible();
    await this._expandAllPanels();
  }

  /**
   * Expand Set Alert Message, Notify Team, and Take Action panels up-front so
   * field locators inside them resolve without on-the-fly toggling later.
   * Arrow IDs flip with state (#expand / #collapse), so iterate by DOM index.
   */
  async _expandAllPanels() {
    const arrows = this.page.locator('.toggleArrow');
    const count = await arrows.count();
    for (let i = 0; i < count; i++) {
      const arrow = arrows.nth(i);
      await arrow.scrollIntoViewIfNeeded().catch(() => {});
      await arrow.click({ force: true }).catch(() => {});
    }
  }

  async _waitForSpa() {
    await this.page.waitForLoadState('domcontentloaded');
    await this.page
      .locator('h1:has-text("Loading")')
      .waitFor({ state: 'hidden', timeout: 30_000 })
      .catch(() => {});
  }

  // ---------- Primary actions ----------

  async fillLogPolicyForm(policy) {
    await this.nameInput.fill(policy.name ?? '');
    if (policy.tag) await this.tagInput.fill(policy.tag);

    if (policy.counter) await this._pickFromDropdown(this.counterTrigger, policy.counter);
    if (policy.aggregation) await this._pickFromDropdown(this.aggregationTrigger, policy.aggregation);
    if (policy.operator) await this._pickFromDropdown(this.operatorTrigger, policy.operator);
    if (policy.value !== undefined && policy.value !== '') {
      await this.valueInput.fill(String(policy.value));
    }

    if (policy.sourceFilter && policy.sourceFilter !== 'Everywhere') {
      await this._pickFromDropdown(this.sourceFilterTrigger, policy.sourceFilter);
      if (policy.source) await this._pickFromDropdown(this.sourceTrigger, policy.source);
    }
    if (policy.resultBy) await this.resultByInput.fill(policy.resultBy);

    if (policy.alertType) await this._pickRadio(this.alertTypeRadio, policy.alertType);
    if (policy.alertType === 'Scheduled') {
      if (policy.schedulerType) await this._pickRadio(this.schedulerTypeRadio, policy.schedulerType);
      if (policy.startDate) {
        await this.startDateInput.click();
        await this.startDateInput.fill(policy.startDate);
        await this.page.keyboard.press('Enter');
      }
      if (policy.hours) await this._pickFromDropdown(this.hoursTrigger, policy.hours);
    }

    if (policy.severity) await this._pickRadio(this.severityRadio, policy.severity);

    if (policy.suppress?.enabled) {
      await this.suppressActionToggle.click();
    }

    if (policy.subject || policy.message) {
      await expect(this.subjectInput).toBeVisible({ timeout: 5_000 });
      if (policy.subject) {
        await this.subjectInput.scrollIntoViewIfNeeded();
        await this.subjectInput.fill(policy.subject);
      }
      if (policy.message) {
        await this.messageInput.scrollIntoViewIfNeeded();
        await this.messageInput.fill(policy.message);
      }
    }

    if (policy.notify || policy.playSound?.enabled) {
      await expect(this.notifyInput).toBeVisible({ timeout: 5_000 });
      if (policy.notify) {
        const recipients = Array.isArray(policy.notify) ? policy.notify : [policy.notify];
        for (const entry of recipients) {
          await this.addNotifyRecipient(entry);
        }
      }
      if (policy.playSound?.enabled) {
        await this.playSoundToggle.click();
      }
    }

    if (policy.actionsToTrigger) {
      await expect(this.actionsTrigger).toBeVisible({ timeout: 5_000 });
      const actions = Array.isArray(policy.actionsToTrigger)
        ? policy.actionsToTrigger
        : [policy.actionsToTrigger];
      for (const action of actions) {
        await this._pickFromDropdown(this.actionsTrigger, action);
      }
    }
  }

  async submit() {
    await this.createPolicyButton.click();
  }

  async createLogPolicy(policy) {
    await this.gotoCreate();
    await this.fillLogPolicyForm(policy);
    await this.submit();
  }

  /**
   * Soft-deletes the policy via the REST API (sets policy.archived = "yes").
   * The UI list keeps archived rows; use `findPolicyIdByName` to verify the
   * record is no longer considered active.
   */
  async deletePolicy(name) {
    const id = await this.findPolicyIdByName(name);
    if (id == null) throw new Error(`Policy "${name}" not found`);
    const token = await this._getAuthToken();
    const result = await this.page.evaluate(async ({ i, t }) => {
      const r = await fetch(`/api/v1/settings/event-policies/${i}`, {
        method: 'DELETE', credentials: 'include',
        headers: { Authorization: `Bearer ${t}` },
      });
      return { status: r.status, text: await r.text().catch(() => '') };
    }, { i: id, t: token });
    if (result.status !== 200) throw new Error(`DELETE returned ${result.status}: ${result.text}`);
  }

  /**
   * Returns the active policy id for `name`, or `null` if no active match.
   * Archived records (`policy.archived === 'yes'`) are treated as absent.
   */
  async findPolicyIdByName(name) {
    const token = await this._getAuthToken();
    const filter = JSON.stringify({ 'key': 'policy.type', 'value': ['Log'], 'entity.count': 'yes' });
    const data = await this.page.evaluate(async ({ f, t, cb }) => {
      const r = await fetch(`/api/v1/settings/event-policies?filter=${encodeURIComponent(f)}&_=${cb}`, {
        credentials: 'include', cache: 'no-store',
        headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' },
      });
      return r.json().catch(() => null);
    }, { f: filter, t: token, cb: Date.now() });
    const match = (data?.result || []).find(
      (p) => p['policy.name'] === name && p['policy.archived'] !== 'yes',
    );
    return match ? match.id : null;
  }

  async _getAuthToken() {
    return this.page.evaluate(() => {
      const raw = localStorage.getItem('auth.token');
      if (!raw) return null;
      try { return JSON.parse(raw).access_token; } catch { return null; }
    });
  }

  // ---------- Notify recipient ----------

  /**
   * Notify accepts a prefix-tagged string (`@user`, email, `/handle`,
   * `#profile`, `!syslog`, …). Commit the token with Enter — this build
   * stores recipients on the backend rather than rendering chips.
   */
  async addNotifyRecipient(value) {
    await this.notifyInput.click();
    await this.notifyInput.fill(value);
    await this.notifyInput.press('Enter');
  }

  // ---------- Assertion helpers ----------

  /**
   * Success signal after submit: the app navigates off /create to the list
   * page. We assert the navigation — a stable, non-flaky indicator (the
   * success toast is too transient to match reliably).
   */
  async expectCreateSuccess() {
    await this.page.waitForURL((u) => !/\/create/.test(u.toString()), { timeout: 15_000 });
    await expect(this.page).not.toHaveURL(/\/create/);
  }

  // ---------- Internal dropdown / radio handling ----------

  async _pickFromDropdown(trigger, value) {
    await trigger.scrollIntoViewIfNeeded();
    const option = this.page
      .locator('.ant-dropdown-menu-item')
      .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(value)}\\s*$`, 'i') })
      .first();

    // Ant's custom v-popover occasionally drops the first open on fast clicks.
    // Retry-open up to 3 times; the short waits below are the one exception to
    // the no-waitForTimeout rule — they cover the popover's open animation,
    // which the app doesn't expose a stable "ready" state for.
    for (let attempt = 0; attempt < 3; attempt++) {
      await trigger.click({ force: true });
      await this.page.waitForTimeout(400);
      if (await option.count()) {
        await option.scrollIntoViewIfNeeded().catch(() => {});
        await option.click();
        return;
      }
      await this.page.keyboard.press('Escape').catch(() => {});
      await this.page.waitForTimeout(250);
    }
    await expect(option).toBeVisible({ timeout: 5_000 });
    await option.click();
  }

  async _pickRadio(group, value) {
    await group
      .locator('.ant-radio-button-wrapper', { hasText: new RegExp(`^\\s*${escapeRegExp(value)}\\s*$`, 'i') })
      .first()
      .click();
  }
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { LogPolicyPage };
