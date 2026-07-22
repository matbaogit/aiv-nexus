---
name: implement-human-approval-gates
description: Bind human decisions to exact claim/entity versions and enforce approval
  before authoritative transitions.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-007
    category: approval
    phase: design-implement
    depends_on:
    - enforce-schema-evidence-gates
---

> ✅ **CÒN HIỆU LỰC sau CR-011 (17/07 tối) — đọc kèm ánh xạ:** scope chuẩn = `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md`; extraction contract = `docs/BA/02_extraction_contract.json`; entity chỉ còn `draft|confirmed` (KHÔNG event-sourcing/CAP-*/EVAL-*). Chỗ nào skill nhắc chi tiết kiến trúc cũ → bỏ chi tiết, giữ nguyên tắc.

# Purpose

Make confirm, correct, reject, clarify, conflict resolution, apply, and publish actions explicit and non-reusable after drift.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Approval Policy`
- `Run state machine`
- `Domain versioning rules`
- `Capability contracts`
- `Approved Canonical Schema Register and action schema refs`
- `Approved Canonical Schema Register`
- `Schema Reconciliation Verdict: PASS`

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
- Approval authorizes one exact transition; it is not evidence that the transition succeeded.
- Approval binds canonical action semantics, versions, and arguments; runtime aliases cannot weaken the binding.

# Procedure

1. Define every review action and the state transition it authorizes.
2. Bind approval to tenant, actor, role, action type, canonical arguments, entity/claim version, and expiry.
3. Invalidate approvals after target, arguments, authority, or version drift.
4. Require a separate apply action after clarification response review.
5. Implement approval-bypass, stale-version, wrong-actor, expiry, and replay tests.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `APPROVAL_GATE.yaml`
- `APPROVAL_TEST_VECTORS.json`
- `APPROVAL_IMPLEMENTATION_REPORT.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- A general “approved in this session” token authorizes later changed data.
- The same person both fabricates and auto-approves a claim.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/implement-human-approval-gates/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/implement-human-approval-gates/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `design-idempotency-replay`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
