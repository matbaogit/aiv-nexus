---
name: design-harness-boundaries
description: DEPRECATED CR-011, khong dung - Select the minimum deterministic harness boundary required for the locked
  AIV Nexus golden workflow.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-001
    category: architecture
    phase: design
    depends_on:
    - build-aiv-nexus-harness
---

> ⛔ **DEPRECATED theo CR-011 (17/07 tối)** — skill này thuộc kiến trúc CŨ đã bị re-scope (event-sourcing / CAP-* / EVAL-001..011 / clarification loop). **KHÔNG dùng để build MVP.** Scope hiện hành: `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md` + `docs/TASKS/`.

# Purpose

Prevent platform overbuilding and clearly separate product runtime, evaluation harness, and development tooling.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `Golden Scenario`
- `AI Architecture`
- `Non-Goals`
- `48-hour delivery plan`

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
- The product runtime must remain a stateful deterministic workflow with bounded typed AI nodes.

# Procedure

1. Map the golden workflow into deterministic steps and typed AI nodes.
2. Separate product runtime, evaluation harness, and Claude development tooling.
3. Classify every mechanism as P0, P1, CUT, or BLOCKED.
4. Reject autonomy features unless a locked requirement proves a deterministic workflow is insufficient.
5. Define the adoption gate and runtime component map.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `HARNESS_BOUNDARY.yaml`
- `HARNESS_COMPONENT_MAP.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Copying Hermes-like infrastructure that the golden workflow does not need.
- Mixing evaluation tooling into the production request path.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/design-harness-boundaries/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/design-harness-boundaries/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `reconcile-existing-runtime-schemas`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
