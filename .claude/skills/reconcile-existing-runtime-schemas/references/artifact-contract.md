# Primary artifact contract

The primary artifact is `09_SCHEMA_RECONCILIATION_VERDICT.yaml`.

Required payload fields:

- `mode`
- `source_precedence`
- `schema_sources`
- `canonical_register`
- `existing_inventory`
- `compatibility_matrix`
- `adapter_plan`
- `migration_plan`
- `open_decisions`
- `conformance`
- `verdict`

For `PASS`, `open_decisions` must be empty, `verdict.unresolved_p0` must be zero, and adapter/migration entries must include approval and machine-test evidence.
