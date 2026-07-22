---
name: build-aiv-nexus-harness
description: DEPRECATED CR-011, khong dung - Orchestrate the AIV Nexus harness from locked inputs through a verified,
  replayable vertical slice.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-000
    category: orchestrator
    phase: orchestrate
    depends_on: []
---

> ⛔ **DEPRECATED theo CR-011 (17/07 tối)** — skill này thuộc kiến trúc CŨ đã bị re-scope (event-sourcing / CAP-* / EVAL-001..011 / clarification loop). **KHÔNG dùng để build MVP.** Scope hiện hành: `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md` + `docs/TASKS/`.

# Purpose

Select only the required micro-skills, enforce the dependency gates, and coordinate design, implementation, evaluation, and final audit.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `solution_manifest.yaml`
- `Locked Solution Pack`
- `Approved Implementation Plan`
- `Data/Fixture/Evaluation Plan`
- `Runtime stack decision`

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
- The orchestrator may route work but cannot invent business semantics or silently mark human approvals.

# Procedure

1. Run repository/input integrity checks and refuse to use templates as canonical specifications.
2. Run design-harness-boundaries and record P0, P1, and CUT mechanisms.
3. Run reconcile-existing-runtime-schemas; require a PASS verdict and publish the canonical schema register.
4. Execute selected skills in the manifest dependency order; every downstream skill must use canonical schema references and stop on any unresolved blocking decision.
5. Require every skill to emit its machine-readable primary artifact and validation evidence.
6. Run implement-runtime-vertical-slice only after design contracts are approved.
7. Run the evaluation harness and final audit before declaring readiness.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `HARNESS_BUILD_PLAN.yaml`
- `HARNESS_BUILD_REPORT.md`
- `HARNESS_SELECTED_SKILLS.md`
- `SCHEMA_RECONCILIATION_VERDICT.yaml` (referenced output from the reconciliation gate)
- `SCHEMA_RECONCILIATION_GATE.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Executing later skills after an earlier blocking gate failed.
- Treating “all files exist” as proof that the harness works.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/build-aiv-nexus-harness/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/build-aiv-nexus-harness/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `design-harness-boundaries`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
