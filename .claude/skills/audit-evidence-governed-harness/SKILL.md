---
name: audit-evidence-governed-harness
description: DEPRECATED CR-011, khong dung - Audit the completed AIV Nexus harness for architecture, state, evidence,
  approval, reliability, replay, security, and evaluation invariants.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-015
    category: audit
    phase: audit
    depends_on:
    - build-fixture-evaluation-harness
---

> ⛔ **DEPRECATED theo CR-011 (17/07 tối)** — skill này thuộc kiến trúc CŨ đã bị re-scope (event-sourcing / CAP-* / EVAL-001..011 / clarification loop). **KHÔNG dùng để build MVP.** Scope hiện hành: `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md` + `docs/TASKS/`.

# Purpose

Return PASS only when the selected P0 harness behavior is proven end-to-end and no high/critical finding remains.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `All harness artifacts`
- `Runtime code and tests`
- `Golden fixture`
- `Trace/evaluation outputs`
- `Schema Reconciliation Verdict and conformance evidence`
- `Schema Reconciliation Verdict and Conformance Evidence`

# Preconditions

- Product direction and golden workflow are human-locked.
- Canonical project files take precedence over templates, drafts, and examples.
- Missing business decisions become explicit blockers.
- The 48-hour P0 scope and non-goals remain binding.
- Dependency artifacts listed in `.claude/SKILL_MANIFEST.yaml` are valid.

# Invariants

- AI outputs remain proposed information until schema, evidence, authority, and human-governance gates pass.
- Canonical organizational state is separate from chat memory, raw documents, embeddings, and model summaries.
- Every material operational claim is addressable by a stable source locator.
- Every authoritative write is idempotent and verified by reading canonical state back.
- Retry and continuation budgets are bounded; recovery cannot duplicate side effects.
- Completion requires machine evidence, not a model assertion or successful HTTP status alone.
- The auditor is read-only and cannot repair findings while claiming independent review.
- Audit must fail when any P0 schema mapping is unresolved or a runtime boundary drops canonical fields.

# Procedure

1. Validate the schema source register, canonical register, compatibility matrix, adapters, migrations, and conformance evidence.
2. Check every P0 workflow step has a typed contract, legal state transition, trace, and eval case.
3. Check no AI output, memory, or retrieval result can directly mutate authoritative state.
4. Check evidence, authority, tenant scope, approval, idempotency, budgets, recovery, and read-back invariants.
5. Run replay twice and compare canonical artifacts plus the normalized trace-event sequence; event IDs and timestamps are expected to differ.
6. Run negative tests for bypass, unsupported claims, duplicate import, stale approval, unknown effects, loop exhaustion, prompt injection, and cross-tenant access.
7. Produce PASS only when machine evidence is complete and no high/critical finding remains.
# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `HARNESS_AUDIT_REPORT.md`
- `HARNESS_READINESS.yaml`
- `INVARIANT_COVERAGE_MATRIX.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Structural tests pass while semantic bypasses remain.
- The same implementation agent writes the audit verdict without independent evidence.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/audit-evidence-governed-harness/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/audit-evidence-governed-harness/tests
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

This is the final audit skill. Return the readiness verdict, unresolved findings, and machine-evidence locations. Do not implement additional scope.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
