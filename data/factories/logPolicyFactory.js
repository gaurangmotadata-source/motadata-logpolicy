/**
 * Factory for Log Policy payloads — aligned to the real Motadata AIOps form.
 *
 * Verified against the live portal:
 *   - Counter options include: event.source, event.category, message,
 *     event.severity, cisco.device.login.audit.* (13 counters total).
 *   - Aggregation for the "message" counter: Count.
 *   - Operator options: Equals, Less Than, Greater Than, Less than or Equal,
 *     Greater than or Equal, Contains, In, Start With, End With, Range.
 *   - Severity is a single radio: Critical | Major | Warning.
 *   - Alert Type: Scheduled | Real Time.
 */

function uniqueSuffix() {
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function buildLogPolicy(overrides = {}) {
  const name = overrides.name ?? `auto-log-policy-${uniqueSuffix()}`;
  return {
    name,
    tag: overrides.tag,

    // Condition (defaults produce a valid Real Time policy)
    counter: overrides.counter ?? 'message',
    aggregation: overrides.aggregation ?? 'Count',
    operator: overrides.operator ?? 'Contains',
    value: overrides.value ?? 'error',
    sourceFilter: overrides.sourceFilter ?? 'Everywhere',
    source: overrides.source,
    resultBy: overrides.resultBy,

    // Scheduling
    alertType: overrides.alertType ?? 'Real Time',
    schedulerType: overrides.schedulerType,
    startDate: overrides.startDate,
    hours: overrides.hours,

    // Severity
    severity: overrides.severity ?? 'Major',

    // Suppression
    suppress: overrides.suppress ?? { enabled: false },

    // Messaging
    subject: overrides.subject ?? `Log alert: ${name}`,
    message: overrides.message ?? 'Automated regression: log policy breach.',

    // Notify Team
    notify: overrides.notify,
    playSound: overrides.playSound ?? { enabled: false },
    actionsToTrigger: overrides.actionsToTrigger,
  };
}

module.exports = { buildLogPolicy };
