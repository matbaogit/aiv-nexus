---
name: enforce-schema-evidence-gates
description: Enforce typed model outputs, stable evidence spans, authority classification,
  and proposal-only semantics.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-006
    category: gates
    phase: design-implement
    depends_on:
    - design-prompt-registry
---

> ✅ **CÒN HIỆU LỰC sau CR-011 (17/07 tối) — đọc kèm ánh xạ:** scope chuẩn = `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md`; extraction contract = `docs/BA/02_extraction_contract.json`; entity chỉ còn `draft|confirmed` (KHÔNG event-sourcing/CAP-*/EVAL-*). Chỗ nào skill nhắc chi tiết kiến trúc cũ → bỏ chi tiết, giữ nguyên tắc.

# Purpose

Reject malformed, unsupported, cross-scope, or over-authoritative model output before persistence.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Approved CANONICAL_SCHEMA_REGISTER.yaml`
- `Approved SCHEMA_COMPATIBILITY_MATRIX.yaml`
- `Approved adapter/migration artifacts and conformance evidence`
- `Stable locator policy`
- `Authority policy`
- `Prompt registry`
- `Approved Adapter/Migration Conformance Evidence`

# Preconditions

- Product direction and golden workflow are human-locked.
- Canonical project files take precedence over templates, drafts, and examples.
- Missing business decisions become explicit blockers.
- The 48-hour P0 scope and non-goals remain binding.
- Dependency artifacts listed in `.claude/SKILL_MANIFEST.yaml` are valid.
- Gate validation must occur against canonical schemas before and after any runtime adapter; silent coercion or field loss is forbidden.

# Invariants

- AI outputs remain proposed information until schema, evidence, authority, and human-governance gates pass.
- Canonical organizational state is separate from chat memory, raw documents, embeddings, and model summaries.
- Every material operational claim is addressable by a stable source locator.
- Every authoritative write is idempotent and verified by reading canonical state back.
- Retry and continuation budgets are bounded; recovery cannot duplicate side effects.
- Completion requires machine evidence, not a model assertion or successful HTTP status alone.
- Validation failure is a governed result and must not be disguised as model or network failure.
- Every gate failure is emitted as the shared violation envelope (path, rule, got, expected, hint) — one format across schema, evidence, and business-rule validators.
- Gate validation must run at canonical boundaries and after runtime round-trip; runtime coercion is not conformance.

# Procedure

1. Validate each model output against its canonical schema without silent coercion.
2. Validate source IDs, exact locators, span boundaries, and excerpt agreement.
3. Reject material claims without supporting evidence or valid tenant/entity scope.
4. Reject direct promotion from proposed information to confirmed state.
5. Create positive, malformed, unsupported, prompt-injected, and cross-tenant gate cases.
6. Emit every gate failure as the shared violation envelope `{verdict, violations[{path, rule, got, expected, hint}]}` so the retry-recovery skill can drive an informed repair; all three validator layers (schema, evidence, business rules) use the same envelope.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `AI_OUTPUT_GATE.yaml`
- `EVIDENCE_GATE_TEST_VECTORS.json`
- `GATE_IMPLEMENTATION_CHECKLIST.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Pydantic/Zod coerces an invalid value into a valid-looking claim.
- A citation points to the right document but the wrong span.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/enforce-schema-evidence-gates/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/enforce-schema-evidence-gates/tests
python tools/validate_skill_pack.py
```

A valid example must pass and the invalid example must fail. For `APPROVED` or `PASS`, source references and verification commands/tests/evidence must be non-empty.

# Exit Criteria

- All required artifacts exist at the approved output location.
- The primary artifact validates against this skill's schema.
- Required dependencies and source references resolve.
- Positive tests pass and negative/bypass cases fail as expected.
- No HIGH or CRITICAL blocker remains open.
- The completion report records assumptions, changed files, commands, tests, and machine evidence.
# Handoff to Next Skill

After this skill passes its artifact, dependency, and verification gates, invoke `implement-human-approval-gates`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
