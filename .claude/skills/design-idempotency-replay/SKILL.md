---
name: design-idempotency-replay
description: DEPRECATED CR-011, khong dung - Define content-addressed import, step deduplication, reset boundaries,
  and deterministic fixture replay.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-008
    category: idempotency
    phase: design
    depends_on:
    - implement-human-approval-gates
---

> ⛔ **DEPRECATED theo CR-011 (17/07 tối)** — skill này thuộc kiến trúc CŨ đã bị re-scope (event-sourcing / CAP-* / EVAL-001..011 / clarification loop). **KHÔNG dùng để build MVP.** Scope hiện hành: `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md` + `docs/TASKS/`.

# Purpose

Make duplicate imports and retries safe and make the golden demo repeatable from immutable inputs.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Fixture Plan`
- `Run state machine`
- `Capability contracts`
- `Prompt registry`
- `Approved Canonical Schema Register and adapter/migration verdict`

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
- The same idempotency key with a different payload must fail, not overwrite or silently reuse.
- Idempotency keys are computed from canonical semantics, not unstable runtime field names.

# Procedure

1. Define source content hashes and import idempotency keys.
2. Define step and write deduplication keys and safe re-execution rules.
3. Define demo reset boundaries that preserve immutable fixtures and prompt/model versions.
4. Bind replay identity to fixture, prompt, schema, model-policy, and golden-script versions.
5. Create duplicate, partial-run, reset, replay drift, and same-key/different-payload tests.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `IDEMPOTENCY_POLICY.yaml`
- `REPLAY_CONTRACT.yaml`
- `REPLAY_TEST_VECTORS.json`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Retrying a timed-out write creates duplicate state events.
- Demo reset deletes immutable fixtures or prompt provenance.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/design-idempotency-replay/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/design-idempotency-replay/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `design-budget-loop-guards`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
