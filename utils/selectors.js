/**
 * Shared locator helpers used across page objects.
 * Keep these tiny and generic — page-specific selectors belong on the POM.
 */

/**
 * Locate a confirmation dialog's primary-action button by label.
 * @param {import('@playwright/test').Page} page
 * @param {RegExp | string} name
 */
function confirmDialogButton(page, name) {
  return page.getByRole('dialog').getByRole('button', { name });
}

/**
 * Locate the first toast/alert matching a text pattern.
 * TODO(selector): confirm the real toast container role / class.
 */
function toastWithText(page, textPattern) {
  return page.getByRole('alert').filter({ hasText: textPattern });
}

module.exports = { confirmDialogButton, toastWithText };
