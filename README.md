# Motadata AIOps — Playwright Regression Suite

End-to-end tests for the Motadata AIOps enterprise portal.

## Quick start

```bash
npm install
npx playwright install
cp .env.example .env   # then fill in PORTAL_USERNAME / PORTAL_PASSWORD

npm test                  # all projects
npm run test:chromium     # chromium only
npm run test:ui           # Playwright UI mode
npm run test:repeat       # --repeat-each=2 to catch flakes
npm run report            # open the HTML report
```

## Layout

```
pages/       Page Objects (one class per page, extend BasePage)
fixtures/    Auth + per-entity data lifecycle
data/        api-client.js + factories/ (unique-ID payload builders)
utils/       Shared locator helpers
tests/       Specs grouped by product module
global-setup.js   One-time UI login → .auth/user.json
```

## Rules

See `.claude/skills/playwright-test-writer/SKILL.md`.

Highlights:
- No locators in tests — everything on the Page Object.
- Web-first assertions only (no `waitForTimeout`).
- Unique IDs from factories; cleanup in fixture teardown.
- Tests use `loggedInPage` fixture — never re-login manually.
