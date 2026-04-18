/**
 * Factory template — copy this file when adding a new entity.
 *
 * Rules:
 *   - Every builder returns a fresh payload with a unique identifier.
 *   - Overrides merge on top of defaults so tests can tweak one field.
 *   - Keep field names aligned with the Motadata portal's UI labels.
 */

function uniqueSuffix() {
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function buildEntity(overrides = {}) {
  const name = overrides.name ?? `auto-entity-${uniqueSuffix()}`;
  return {
    name,
    ...overrides,
  };
}

module.exports = { buildEntity };
