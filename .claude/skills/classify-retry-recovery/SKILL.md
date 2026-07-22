---
name: classify-retry-recovery
description: Classify failures and define bounded retry, reconciliation, fallback,
  pause, escalation, and safe-failure behavior.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-010
    category: reliability
    phase: design
    depends_on:
    - design-budget-loop-guards
---

> ✅ **CÒN HIỆU LỰC sau CR-011 (17/07 tối) — đọc kèm ánh xạ:** scope chuẩn = `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md`; extraction contract = `docs/BA/02_extraction_contract.json`; entity chỉ còn `draft|confirmed` (KHÔNG event-sourcing/CAP-*/EVAL-*). Chỗ nào skill nhắc chi tiết kiến trúc cũ → bỏ chi tiết, giữ nguyên tắc.

# Purpose

Ensure each failure class has a safe next action and retries never amplify side effects.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Failure Behavior`
- `Capability contracts`
- `Budget/loop policy`
- `48-hour constraints`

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
- UNKNOWN or PARTIAL write effects require reconciliation before any equivalent retry.
- Every retry answers "what will the model know that it did not know last time"; blind fixed-count retries are forbidden.
- Repairable failures return a structured violation envelope (path, rule, got, expected, hint); silent heuristic repair of model output is forbidden.

# Procedure

1. Create failure classes by workflow step and effect disposition.
2. Define retryable, repairable, reconcilable, fallback, approval, and terminal failure behavior.
3. Define per-capability retry budgets, timeout, backoff, and recovery ladder.
4. Prevent unchanged retries for deterministic or policy failures.
5. Create failure-injection cases for every P0 capability.
6. Define the repair-feedback envelope returned to the model on repairable failures: `{verdict, violations[{path, rule, got, expected, hint}]}` — the retry message resends the prior output plus this envelope and instructs the model to fix ONLY the listed violations, keeping every other field byte-identical.
7. Split model-output failures into parse failures (unreadable JSON → one plain resample, no feedback) and semantic failures (valid JSON violating rules → one feedback repair); forbid silent heuristic repair of malformed output.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `RETRY_RECOVERY_POLICY.yaml`
- `FAILURE_INJECTION_CASES.json`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- All exceptions receive the same retry policy.
- A prompt/schema failure is retried unchanged until budget exhaustion.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/classify-retry-recovery/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/classify-retry-recovery/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `implement-readback-verification`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
