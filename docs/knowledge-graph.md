# Motadata AIOps — Log Policy Knowledge Graph

Based on hands-on exploration of the portal (`/settings/policy-settings/policies/log/create`) and the docs. Entities in **CAPS**, fields in `code`, cardinalities on edges.

---

## 1. Top-level entity graph

```
┌──────────────────────┐
│      USER            │  (admin, operator, viewer)
│  id, name, role      │
└──────────┬───────────┘
           │ authored-by (1:N)
           ▼
┌──────────────────────────────────────────────┐
│              EVENT POLICY                    │  ◄─── api: /api/v1/settings/event-policies
│  id, policy.name, policy.type, policy.state  │       policy.type ∈ {Log, Metric, Flow, Trap,
│  policy.title, policy.archived, ...          │                      Availability, APM, Anomaly,
└──┬───────────────┬───────────┬──────┬────────┘                      Forecast, NetRoute, NCM, RUM}
   │ has-condition │ has-alert │ notif│ takes-
   │ (1:1)         │ (1:1)     │ (1:N)│ action
   ▼               ▼           ▼      ▼ (0:N)
┌──────────┐  ┌──────────┐ ┌────────┐ ┌─────────┐
│CONDITION │  │  ALERT   │ │ NOTIFY │ │ RUNBOOK │
│          │  │ (schedule│ │RECIPIENT│ │ (Ping,  │
│          │  │  +severity)│ │        │ │ Linux   │
│          │  │          │ │        │ │ Kill,…) │
└────┬─────┘  └────┬─────┘ └───┬────┘ └─────────┘
     │             │           │
     │ uses        │ rendered  │ resolves-to
     ▼             ▼           ▼
┌──────────┐  ┌──────────┐ ┌────────────────┐
│ COUNTER  │  │ ALERT    │ │  RECIPIENT     │
│ (log     │  │ MESSAGE  │ │  @User         │
│  field)  │  │ subject, │ │  plain email   │
│          │  │ message  │ │  /Teams handle │
└────┬─────┘  └──────────┘ │  #User Profile │
     │                     │  !syslog       │
     │ filtered-by         │  SNMP trap     │
     ▼                     └────────────────┘
┌──────────┐
│  SOURCE  │  Source Filter ∈ {Everywhere, Source Host, Source Type, Group}
│  scope   │  Source — depends on Source Filter
└──────────┘
```

---

## 2. Condition sub-graph

```
CONDITION
├── counter            : log field (e.g., message, event.severity, event.source,
│                                    cisco.device.login.audit.severity, …)
├── aggregation        : Count  (only option for "message"; varies per counter)
├── operator           : Equals | Less Than | Greater Than |
│                         Less than or Equal | Greater than or Equal |
│                         Contains | In | Start With | End With | Range
├── value              : scalar         (when operator ≠ Range)
│   ├── startValue     : scalar         (when operator = Range)
│   └── endValue       : scalar         (when operator = Range)
├── sourceFilter       : Everywhere (default) | Source Host | Source Type | Group
├── source             : dependent on sourceFilter (populated from monitors/groups)
└── resultBy           : free-text grouping key (optional)
```

**Example:** `counter=message, aggregation=Count, operator=Contains, value="error"` → "alert when any log's `message` field contains the substring *error*."

---

## 3. Alert sub-graph

```
ALERT
├── alertType          : Real Time | Scheduled         (radio)
│   ├── Real Time      : evaluate as events stream
│   └── Scheduled
│       ├── schedulerType : Once | Daily | Weekly | Monthly   (radio)
│       ├── startDate     : required
│       ├── hours         : 00:00 … 23:55 (5-min increments)
│       ├── days          : multi-select   (when Weekly)
│       ├── months+dates  : multi-select   (when Monthly)
│       └── dates only    : multi-select   (when Once)
│
├── severity           : Critical | Major | Warning      (radio — single value)
│
├── suppress
│   ├── enabled        : switch (OFF default)
│   └── suppressWindow : duration (if enabled) — "execute once then suppress"
│
└── message            : { subject, message }   (macro-enabled templates,
                                                  rendered at alert time)
```

*Note:* the public docs describe severity as *thresholds* (Critical/Major/Warning each with a value). This build exposes it as a single radio — a meaningful product-vs-doc divergence.

---

## 4. Notify & Action sub-graphs

```
NOTIFY TEAM                              TAKE ACTION
├── notify[] (chip/autocomplete)         ├── actionsToTrigger[]
│    prefix grammar:                     │    ├── Ping
│    @User            → registered user  │    ├── Linux Process Kill
│    plain-email      → email            │    ├── Windows Start/Stop/Restart Service
│    /Handle          → team handle      │    ├── Windows Shutdown System
│    #User Profile    → user profile     │    ├── VMWare Reset VM / Shutdown Guest OS
│    !syslog profile  → syslog forwarder │    ├── HyperV VM Start/Stop
│    (SNMP trap)      → SNMP profile     │    ├── Citrix Xen VM Start/Stop
│                                        │    ├── Solaris Top 10 Processes (by Memory)
├── playSound                            │    └── MAC Scanner
│   ├── enabled    : switch              │
│   └── severity   : Critical|Major|     └── "Create New Runbook" escalation button
│                    Warning  (if on)
```

**Notify cardinality:** N recipients per policy; each recipient is parsed by its prefix into a concrete RECIPIENT entity.

---

## 5. Runtime relationships (triggered at evaluation time)

```
LOG EVENT ──(matches counter + source scope)──► CONDITION
                                                    │
                                                    │ evaluated via operator+value
                                                    ▼
                                                BREACH?
                                                    │ yes
                    ┌───────────────────────────────┤
                    │                               │
                    ▼                               ▼
                 ALERT                        SUPPRESSION CHECK
       (severity, subject, message)        (within suppressWindow?)
                    │                               │ not suppressed
                    │ ◄─────────────────────────────┘
                    │
       ┌────────────┼──────────────┐
       ▼            ▼              ▼
   NOTIFY      PLAY SOUND      EXECUTE RUNBOOK
   RECIPIENTS  (if severity    (if configured)
               matches)
```

---

## 6. Persistence & lifecycle (API)

```
CREATE  POST   /api/v1/settings/event-policies
READ    GET    /api/v1/settings/event-policies?filter={"key":"policy.type",
                                                        "value":["Log"],
                                                        "entity.count":"yes"}
READ 1  GET    /api/v1/settings/event-policies/{id}
DELETE  DELETE /api/v1/settings/event-policies/{id}   ⚠ soft-archive
                                                        (sets policy.archived = "yes";
                                                         record still returned by LIST)
AUTH    Bearer JWT from localStorage["auth.token"].access_token  (TTL ~10 min)
```

**Lifecycle states** (derived from fields):

```
policy.state     : yes (active) | no (disabled)
policy.archived  : no | yes        (soft-deleted)
policy.scheduled : yes | no        (Alert Type = Scheduled?)
```

---

## 7. Cross-policy entity reuse

These are shared across Log / Metric / Flow / Trap / etc.:

- **Counters** — each policy type pulls from its own counter catalog, but Aggregations/Operators are shared shape.
- **Runbooks** (`Ping`, `Windows Start Service`, …) — one catalog, selectable from any policy type.
- **Recipients / Integration Profiles** — user/email/syslog/SNMP profiles are reused everywhere.
- **Severity taxonomy** — `Critical > Major > Warning` is portal-wide.

---

## 8. Gaps between docs and this build

| Docs claim | Reality in build 8.2.3 |
|---|---|
| 3 severity threshold fields (Critical/Major/Warning each with a value) | Single severity radio; single `value` input |
| "Declare Incident" section with Integration Profile picker | **Not present** in the Log Policy form |
| `.ant-form-item` labels with proper `<label for>` | Labels are `<label>` wrappers with text in a nested `<div>`, no `for` attribute |
| Baseline Alert (Absolute / Relative) | Not surfaced here — may be a Metric Policy–only feature |
| Hard delete | **Soft-archive** — deleted items still appear in the list with `policy.archived="yes"` |

---

## 9. One-sentence product summary

> An **Event Policy** is a named rule that watches a **Counter** scoped by a **Source Filter**, evaluates it against an **Operator/Value** either in Real Time or on a Schedule, and when breached raises an **Alert** of a chosen **Severity** which notifies **Recipients** and/or runs a **Runbook** — with **Suppression** to prevent alert storms.
