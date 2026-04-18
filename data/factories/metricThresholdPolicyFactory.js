/**
 * Factory for Metric Threshold Policy payloads.
 *
 * Produces unique names so parallel workers do not collide.
 *
 * NOTE: The exact field names and allowed values below mirror the terminology
 * in the Motadata AIOps docs (monitor type, metric, operator, threshold value,
 * severity). Actual API/UI field keys must be confirmed once the portal has
 * been explored.
 *   - TODO(api): confirm JSON schema of POST /api/policies/metric
 *   - TODO(values): confirm accepted enum values for operator and severity.
 */

function uniqueSuffix() {
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

/**
 * @param {Partial<{
 *   name: string,
 *   description: string,
 *   monitorType: string,
 *   metric: string,
 *   operator: string,
 *   thresholdValue: number,
 *   severity: string,
 * }>} [overrides]
 */
function buildMetricThresholdPolicy(overrides = {}) {
  const name = overrides.name ?? `auto-metric-policy-${uniqueSuffix()}`;
  return {
    name,
    description: overrides.description ?? 'Automated regression: CPU threshold policy',
    // TODO(values): Confirm the exact labels displayed in the UI dropdowns.
    monitorType: overrides.monitorType ?? 'Linux Server',
    metric: overrides.metric ?? 'CPU Utilization',
    operator: overrides.operator ?? 'Greater than',
    thresholdValue: overrides.thresholdValue ?? 80,
    severity: overrides.severity ?? 'Critical',
  };
}

module.exports = { buildMetricThresholdPolicy };
