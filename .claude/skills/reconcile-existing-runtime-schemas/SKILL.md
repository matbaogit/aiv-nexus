---
name: reconcile-existing-runtime-schemas
description: DEPRECATED CR-011, khong dung - Reconcile locked Lead/BA domain schemas, Solution Pack contracts, existing runtime schemas, and skill references before any AIV Nexus harness implementation.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-016
    category: schema-governance
    phase: design-gate
    depends_on:
      - design-harness-boundaries
---

> ⛔ **DEPRECATED theo CR-011 (17/07 tối)** — skill này thuộc kiến trúc CŨ đã bị re-scope (event-sourcing / CAP-* / EVAL-001..011 / clarification loop). **KHÔNG dùng để build MVP.** Scope hiện hành: `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md` + `docs/TASKS/`.

# Purpose

Create one approved canonical schema register and prove that every P0 runtime, database, API, event, and LLM-output schema is directly compatible or covered by an approved, tested adapter or migration.

This skill prevents Claude from silently choosing between conflicting schema documents or treating a generic skill example as the product schema.

# When to Use

Run this skill immediately after `design-harness-boundaries`.

Use it in both modes:

- `GREENFIELD`: no product schema exists in code yet; validate that locked documents are internally consistent and create the canonical register.
- `BROWNFIELD`: schemas already exist in code, migrations, API DTOs, events, Pydantic/Zod models, or LLM structured outputs; inventory and reconcile them before implementation.

# Required Inputs

- Official problem brief.
- Human Lock and approved BA/Lead decision records.
- Lead/BA domain, data-model, and state-transition documents.
- Locked Solution Pack and approved Implementation Plan.
- Existing database models and migrations.
- Existing Pydantic, SQLModel, Zod, JSON Schema, TypeScript, API DTO, event, and LLM-output schemas.
- AIV Nexus skill-pack schemas and examples as non-canonical references.

# Preconditions

- `HARNESS_BOUNDARY.yaml` exists and identifies the P0 domain objects and write paths.
- Every schema source has a path, owner, version/status, and authority class.
- Templates, examples, and generated drafts are explicitly marked non-canonical.
- Missing human decisions remain blockers; they are not filled from code conventions or model preference.

# Source Precedence

Use this precedence unless a locked decision record explicitly states otherwise:

1. Official brief.
2. Human Lock and BA/Lead-approved decisions.
3. BA/Lead-owned canonical domain/schema documents.
4. Locked Solution Pack and approved Implementation Plan.
5. Existing runtime/database/API/event schemas.
6. Skill-pack templates and examples.

A lower-precedence source may prove implementation compatibility but cannot redefine business semantics.

# Invariants

- Never silently rename, drop, default, coerce, merge, or reinterpret a field.
- A same-looking field name is not proof of semantic equivalence.
- `BlockerCandidate` is not `ConfirmedBlocker`; `PROPOSED` is not `CONFIRMED`.
- AI-output schemas cannot authorize direct writes to confirmed organizational state.
- `organization_id`, exact evidence locator, source version, state/entity version, and approval/idempotency fields cannot be discarded at an adapter boundary.
- Every adapter must pass canonical → runtime → canonical round-trip tests.
- Every migration must include data-preservation, read-back, rollback/fallback, and conformance evidence.
- All downstream skills must reference the approved canonical register; generic skill examples are never product schema definitions.
- P0 implementation remains blocked while any `POLICY_CONFLICT`, `SEMANTIC_CONFLICT`, or `DECISION_REQUIRED` item is unresolved.

# Compatibility Classification

Classify every object/field mapping as exactly one of:

- `COMPATIBLE`: same semantics and compatible representation; use directly.
- `NAMING_ADAPTER`: same semantics and type; names differ.
- `REPRESENTATION_ADAPTER`: same semantics; representation differs and an explicit reversible mapping exists.
- `ADDITIVE_CHANGE`: a new optional/non-breaking field or constraint can be added safely.
- `MIGRATION_REQUIRED`: required structure/field/constraint is missing or persistence must change.
- `POLICY_CONFLICT`: implementation permits behavior forbidden by authority, approval, tenant, evidence, or state policy.
- `SEMANTIC_CONFLICT`: two fields/objects have different business meaning despite similar names.
- `DECISION_REQUIRED`: locked or candidate canonical sources disagree and a human owner must decide.

# Procedure

1. Build `00_SCHEMA_SOURCE_REGISTER.yaml`; record path, section, owner, version, status, authority rank, and whether each source may define business semantics.
2. Detect conflicts among locked/approved documentation before inspecting runtime code.
3. Build `01_CANONICAL_SCHEMA_REGISTER.yaml` from the highest-precedence consistent sources. Give each object/version a stable schema reference.
4. Inventory all implementation schemas in `02_EXISTING_SCHEMA_INVENTORY.yaml`, including database, API, event, prompt input/output, and read-back representations.
5. Produce `03_SCHEMA_CONFLICT_REPORT.md`; separate evidence, inference, recommendation, decision owner, and P0 impact.
6. Populate `04_SCHEMA_COMPATIBILITY_MATRIX.yaml` for every P0 object and field.
7. Create `05_SCHEMA_ADAPTER_PLAN.md` only for reversible semantic matches. Define both directions and field-loss policy.
8. Create `06_SCHEMA_MIGRATION_PLAN.md` for persistence/API/model changes. Include backfill, data preservation, read-back, rollback/fallback, and owner approval.
9. List unresolved human decisions in `07_OPEN_SCHEMA_DECISIONS.md` with exact alternatives and consequences.
10. Create `08_SCHEMA_CONFORMANCE_TEST_PLAN.md`, including round-trip, policy, tenant, evidence, version, migration, backward-compatibility, and negative tests.
11. Emit `09_SCHEMA_RECONCILIATION_VERDICT.yaml`. Mark `PASS` only when every P0 mapping is compatible or covered by an approved and verified adapter/migration, with zero unresolved P0 decisions.
12. Update downstream artifacts to reference the canonical register rather than re-declaring product schemas.

# Decision Table

| Condition | Required behavior |
|---|---|
| Repository has no runtime schemas | Use `GREENFIELD`; still detect documentation conflicts and create a canonical register. |
| Same semantics, different name | `NAMING_ADAPTER`; require round-trip test. |
| Same semantics, reversible enum/shape difference | `REPRESENTATION_ADAPTER`; document mapping and unknown-value behavior. |
| Required canonical field is absent | `MIGRATION_REQUIRED`; block until approved and tested. |
| Runtime lets model output become confirmed state | `POLICY_CONFLICT`; change implementation, do not adapt around it. |
| Candidate and confirmed blocker are conflated | `SEMANTIC_CONFLICT`; require BA decision or separate objects. |
| Two locked documents disagree | `DECISION_REQUIRED`; stop and name the decision owner. |
| Migration can lose/reinterpret data | Block; require explicit human approval and preservation proof. |
| P0 mapping has no testable resolution | Verdict `BLOCKED`; do not invoke downstream skills. |

# Required Artifacts

Create these in `docs/ai/harness/schema/` in the target repository:

- `00_SCHEMA_SOURCE_REGISTER.yaml`
- `01_CANONICAL_SCHEMA_REGISTER.yaml`
- `02_EXISTING_SCHEMA_INVENTORY.yaml`
- `03_SCHEMA_CONFLICT_REPORT.md`
- `04_SCHEMA_COMPATIBILITY_MATRIX.yaml`
- `05_SCHEMA_ADAPTER_PLAN.md`
- `06_SCHEMA_MIGRATION_PLAN.md`
- `07_OPEN_SCHEMA_DECISIONS.md`
- `08_SCHEMA_CONFORMANCE_TEST_PLAN.md`
- `09_SCHEMA_RECONCILIATION_VERDICT.yaml`

The machine-validated primary artifact is `09_SCHEMA_RECONCILIATION_VERDICT.yaml`. Use the templates in this skill directory.

# Failure Modes

- Choosing whichever schema is easiest to implement instead of following authority precedence.
- Mapping `quote` to `evidence_locator` although one is text and the other is an addressable source span.
- Treating enum names as equivalent without comparing transition semantics.
- Adding defaults for missing tenant, source-version, or approval fields.
- Writing an adapter that drops canonical fields or cannot round-trip.
- Declaring PASS because a migration is proposed but not approved/tested.
- Letting downstream skills create new versions of objects already in the canonical register.

# Anti-patterns

- Do not rewrite all existing code merely to match documentation naming.
- Do not preserve existing code behavior when it violates human-governance policy.
- Do not treat Pydantic/Zod coercion as schema reconciliation.
- Do not use LLM judgment as the conformance test.
- Do not let skill templates outrank BA/Lead-approved semantics.

# Verification

From the pack root:

```bash
python tools/validate_skill_pack.py --skill reconcile-existing-runtime-schemas
python -m pytest -q --import-mode=importlib .claude/skills/reconcile-existing-runtime-schemas/tests
python tools/validate_artifact.py .claude/skills/reconcile-existing-runtime-schemas/schemas/artifact.schema.json <path-to-SCHEMA_RECONCILIATION_VERDICT.yaml>
python tools/validate_schema_reconciliation.py <path-to-SCHEMA_RECONCILIATION_VERDICT.yaml>
```

Required proof includes:

- documentation-conflict detection;
- classification tests for all eight compatibility classes;
- round-trip adapter tests;
- migration data-preservation/read-back tests;
- policy-conflict and semantic-conflict blocking tests;
- orchestration test proving downstream skills cannot run before PASS.

# Exit Criteria

- Source authority and precedence are explicit.
- Canonical register has one definition per object/version.
- Every P0 runtime object and field appears in the compatibility matrix.
- Every adapter is approved and round-trip verified.
- Every migration is approved and has preservation/read-back evidence.
- No unresolved P0 `DECISION_REQUIRED`, policy conflict, or semantic conflict remains.
- `09_SCHEMA_RECONCILIATION_VERDICT.yaml` validates and reports `PASS` with `unresolved_p0: 0`.
- Downstream skill artifacts reference the canonical register and compatibility matrix.

# Handoff to Next Skill

After this skill passes, invoke `design-context-provenance` using the approved canonical schema register and compatibility matrix. If the verdict is not `PASS`, stop harness implementation.

# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
- `references/classification-guide.md`
