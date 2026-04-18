/**
 * BasePage — shared navigation + readiness helpers for all page objects.
 * Every Page Object in `pages/` extends this class.
 */
class BasePage {
  constructor(page) {
    this.page = page;
  }

  /**
   * Waits until the page's primary async work has settled. Uses `networkidle`
   * as a coarse signal; individual POMs should follow with a visible-element
   * assertion for precision (see `goto` implementations).
   */
  async waitForReady() {
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = { BasePage };
