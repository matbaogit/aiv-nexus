---
name: implement-readback-verification
description: Verify every authoritative write by reading canonical state back and
  checking typed postconditions.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-011
    category: verification
    phase: design-implement
    depends_on:
    - classify-retry-recovery
---

> ✅ **CÒN HIỆU LỰC sau CR-011 (17/07 tối) — đọc kèm ánh xạ:** scope chuẩn = `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md`; extraction contract = `docs/BA/02_extraction_contract.json`; entity chỉ còn `draft|confirmed` (KHÔNG event-sourcing/CAP-*/EVAL-*). Chỗ nào skill nhắc chi tiết kiến trúc cũ → bỏ chi tiết, giữ nguyên tắc.

# Purpose

Separate command acceptance from verified business completion.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Capability contracts`
- `Persistence model`
- `Projection rules`
- `Recovery policy`
- `Approved Canonical Schema Register and runtime read-back adapter`
- `Approved Canonical Schema Register`
- `Verified Runtime Adapters/Migrations`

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
- A successful command response is never sufficient proof that canonical state changed correctly.
- Verification compares canonical expected and canonicalized read-back objects after round-trip conversion.

# Procedure

1. List every write capability and its authoritative read-back operation.
2. Define expected event ID, entity version, projection value, provenance, and audit record.
3. Fail closed when read-back is missing, stale, partial, or mismatched.
4. Reconcile UNKNOWN effects before deciding whether a retry is safe.
5. Implement stale-read, partial-write, false-success, duplicate-event, and projection-mismatch tests.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `READBACK_VERIFICATION.yaml`
- `POSTCONDITION_TEST_VECTORS.json`
- `VERIFICATION_IMPLEMENTATION_REPORT.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Verification reads a cache rather than the authoritative store.
- A targeted check is promoted to full-workflow success.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/implement-readback-verification/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/implement-readback-verification/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `implement-trace-observability`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
