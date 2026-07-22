# Compatibility classification guide

| Classification | Meaning | Typical action | Can auto-continue? |
|---|---|---|---|
| `COMPATIBLE` | Same semantics and compatible representation | Reuse | Yes |
| `NAMING_ADAPTER` | Same semantics/type, different names | Reversible field adapter | After tests |
| `REPRESENTATION_ADAPTER` | Same semantics, reversible representation | Explicit map + unknown-value policy | After approval/tests |
| `ADDITIVE_CHANGE` | Safe optional/non-breaking addition | Add field/constraint | After owner review |
| `MIGRATION_REQUIRED` | Required persistence/API/model change | Approved migration + backfill/read-back | No, until verified |
| `POLICY_CONFLICT` | Existing behavior violates governance/security | Change implementation | No |
| `SEMANTIC_CONFLICT` | Business meanings differ | Human decision/separate objects | No |
| `DECISION_REQUIRED` | Canonical sources disagree | BA/Lead/owner decision | No |

A mapping must never be downgraded from a blocking class merely because an implementation would be easier.
