# Schema reconciliation design invariants

- Human-approved business semantics outrank implementation convenience and skill examples.
- One canonical object/version has exactly one approved definition.
- Same names do not imply same semantics; different names do not imply incompatibility.
- Adapters are reversible semantic boundaries, not silent coercion layers.
- Required tenant, evidence, source-version, state-version, approval, and idempotency fields survive every boundary.
- AI-originated data remains `PROPOSED`; runtime representation cannot bypass human confirmation.
- P0 implementation cannot begin with unresolved policy, semantic, or decision conflicts.
- Every adapter and migration is proven through machine-executed conformance evidence.
