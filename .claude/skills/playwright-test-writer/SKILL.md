---
name: playwright-test-writer
description: Write Playwright JavaScript end-to-end tests for this enterprise B2B portal's regression suite. Use whenever the user asks to author, add, or generate a Playwright test, a .spec.js file, a Page Object, a data factory, or a test fixture — even if they don't say "Playwright" explicitly. Also use when converting a test plan scenario or manual steps into automation, or when extending an existing module's test coverage.
---

# Writing Playwright Tests In This Project

This project uses a layered Page Object Model with Playwright fixtures and data factories. Every new test must fit this architecture. Read the spec (`docs/superpowers/specs/2026-04-18-playwright-test-suite-design.md`) if you need broader context.

## The architecture in one glance

```
pages/       Page Objects — one class per page, extends BasePage
fixtures/    Auth + per-test data lifecycle (create in beforeEach, delete in afterEach)
data/        api-client.js + factories/ (unique-ID payload builders)
utils/       Shared locator helpers and waits
tests/       Specs grouped by product module (e.g., tests/tickets/create.spec.js)
```

## Core rules (non-negotiable)

These rules come from real flakiness and maintenance pain on enterprise portals. Follow them.

### 1. Never put locators in tests
Every selector lives on a Page Object. If a test contains `page.locator(...)`, `page.getByRole(...)`, or any raw locator, it's wrong. Tests call `modulePage.createTicket(data)` — not `modulePage.page.getByRole('button').click()`.

**Why:** selectors change; tests shouldn't. When a UI team renames a button, one Page Object changes, not twenty tests.

### 2. Locator preference order
1. `data-testid` (if the portal provides them)
2. `getByRole` with accessible name
3. `getByLabel` (form fields)
4. `getByText` (buttons, links)
5. CSS/XPath — only as a last resort, and never with `nth-child` or deep chains.

### 3. Waits — web-first assertions only
Use `await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()`. They auto-retry.
**Banned:** `page.waitForTimeout(ms)`. If you think you need it, you don't — find the right assertion instead. The one exception is a documented workaround for a genuine race the app owns; write a comment explaining why.

### 4. Every test cleans up after itself
If a test creates data, a fixture's `afterEach` deletes it — not the test body. Cleanup must run even when the test fails, which means it belongs in fixture teardown, not `finally` blocks.

### 5. Unique IDs from factories
Never hardcode names like `"test-ticket-1"` — parallel workers will collide. Always go through a factory that produces unique IDs (`build<Entity>()` returns fresh data each call).

### 6. Actions in business language
Page Object methods read like the user's intent: `createTicket`, `assignToUser`, `closeModal`. Not `clickSubmit`, `fillField1`. Someone reading the test should follow the scenario without knowing the DOM.

### 7. One assertion focus per test
A test verifies one behavior. Setup can be complex; the assertion should be specific. Don't pile five unrelated assertions into one test "for efficiency" — you lose failure signal.

## Workflow for writing a new test

1. **Read the scenario** from the user's test plan. Understand the happy path, the pre-conditions, and the expected outcome.
2. **Explore the page** via the browser MCP if available — confirm real selectors. If not available, ask for a screenshot or an HTML dump of the relevant page.
3. **Find or create the Page Object.** If `pages/<Module>Page.js` already exists, extend it. If not, create it extending `BasePage`. Add only the locators and actions this test needs — don't over-build.
4. **Find or create the factory.** If the scenario needs test data, check `data/factories/` for an existing builder. If none fits, copy `data/factories/_template.js` and customize.
5. **Find or create the module fixture.** If tests in this module need seeded data, extend `fixtures/data.fixture.js` with a module fixture that creates the record in `beforeEach` and deletes it in `afterEach`. Prefer API calls via `data/api-client.js`; fall back to UI if no API exists.
6. **Write the spec.** Import the fixture. Write the test as: setup (via fixture), action (via page object method), assertion (via web-first expect).
7. **Run it — red, then green.** First run should fail in a clean way (missing page method, wrong selector). Fix until it passes.
8. **Prove it's stable.** Run on Chromium + Firefox, `--repeat-each=2`. If any run flakes, fix the root cause (usually a locator or wait).
9. **Commit.** `test(<module>): add <scenario>` — one scenario per commit when practical.

## Skeleton for a new test file

```javascript
const { test, expect } = require('../../fixtures/<module>.fixture');
const { <Module>Page } = require('../../pages/<Module>Page');

test.describe('<Module>: <feature area>', () => {
  test('<scenario from test plan>', async ({ loggedInPage, <entity> }) => {
    const modulePage = new <Module>Page(loggedInPage);
    await modulePage.goto();

    await modulePage.<actionInBusinessLanguage>(<entity>);

    await expect(modulePage.<stateLocator>).toHaveText(<expectedText>);
  });
});
```

## Skeleton for a new Page Object

```javascript
const { BasePage } = require('./BasePage');

class <Module>Page extends BasePage {
  constructor(page) {
    super(page);
    // Locators as getters or fields. Prefer getByRole / getByLabel.
    this.header = page.getByRole('heading', { name: /<module name>/i });
    this.createButton = page.getByRole('button', { name: /create|new|add/i });
    // ... more locators
  }

  async goto() {
    await this.page.goto('/<module-path>');
    await this.waitForReady();
    await expect(this.header).toBeVisible();
  }

  async <actionInBusinessLanguage>(entity) {
    await this.createButton.click();
    // ... action sequence
  }
}

module.exports = { <Module>Page };
```

## Skeleton for a module fixture

```javascript
const { test: dataTest, expect } = require('./data.fixture');
const { build<Entity> } = require('../data/factories/<entity>Factory');
const { createApiClient } = require('../data/api-client');

exports.test = dataTest.extend({
  <entity>: async ({}, use) => {
    const api = await createApiClient();
    const payload = build<Entity>();
    const response = await api.post('/api/<entities>', { data: payload });
    const record = await response.json();
    try {
      await use(record);
    } finally {
      await api.delete(`/api/<entities>/${record.id}`);
      await api.dispose();
    }
  },
});

exports.expect = expect;
```

## Common mistakes to avoid

- Writing tests that log in themselves — the `loggedInPage` fixture already does that via `storageState`.
- Creating a Page Object method for every click — methods should encapsulate *intent*, not *clicks*.
- Copy-pasting selectors into multiple page objects — if a widget is shared (e.g., a confirmation modal), make it a small utility in `utils/selectors.js`.
- Forgetting to delete test data in teardown — the environment degrades fast.
- Using `test.skip()` without a tracked reason — use the `@flaky` tag so quarantined tests are visible.

## When you're done

Hand the finished test(s) to the `qa-reviewer` agent (or let the user do that) before committing. The reviewer checks POM compliance, flakiness defenses, data hygiene, coverage, and negative-path handling. Fix any issues it flags.
