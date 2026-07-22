---
name: implement-deterministic-rule-engine
description: Implement the approved R01-R07 deterministic risk rules (BA risk rule matrix)
  over confirmed records, producing Watch/At-Risk/High alerts with evidence and next action.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-017
    category: domain-rules
    phase: implement
    depends_on:
    - implement-runtime-vertical-slice
---

# Purpose

Implement the CR-011 rule engine exactly as the BA risk rule matrix defines it (MVP.md BA-P0.4, artefact `03_risk_rule_matrix.md`): seven deterministic rules R01-R07 over CONFIRMED records only, three risk levels (watch / at_risk / high), every alert carrying evidence and a next action. No AI computes or adjusts risk.

# When to Use

Use this skill only after the runtime vertical slice passes and the BA risk rule matrix has been approved by the Lead. The matrix is frozen after approval — implement it verbatim.

# Required Inputs

- `Approved 03_risk_rule_matrix.md (BA artefact, Lead-approved)`
- `Approved 01_glossary_and_blocker_definition.md (blocker types, no-deadline rule)`
- `CR-011 change record (supersedes CR-008)`
- `Seed data with the four required blocker situations`

# Preconditions

- Product direction and golden workflow are human-locked.
- Canonical project files take precedence over templates, drafts, and examples.
- Missing business decisions become explicit blockers.
- The 48-hour P0 scope and non-goals remain binding.
- Dependency artifacts listed in `.claude/SKILL_MANIFEST.yaml` are valid.
- Rule conditions and alert wording come from the approved matrix, never invented in code.

# Invariants

- AI outputs remain proposed information until schema, evidence, authority, and human-governance gates pass.
- Canonical organizational state is separate from chat memory, raw documents, embeddings, and model summaries.
- Every material operational claim is addressable by a stable source locator.
- Every authoritative write is idempotent and verified by reading canonical state back.
- Retry and continuation budgets are bounded; recovery cannot duplicate side effects.
- Completion requires machine evidence, not a model assertion or successful HTTP status alone.
- Rules run ONLY over CONFIRMED records; draft records never trigger alerts (confirm gate).
- Exactly seven rules R01-R07 with levels: R01 at_risk, R02 high, R03 at_risk, R04 watch, R05 watch, R06 high, R07 high (R07 approved by Lead per CR-013: overdue task with no blocker).
- A blocker does NOT require a deadline to exist; deadlines only raise risk level (CR-011 supersedes the old deadline rule).
- Precedence: an item matching several rules gets the HIGHEST level and lists ALL matched rule ids.
- Every alert carries evidence (source-linked) and a suggested next action.
- The engine is pure and deterministic: same data in, same alerts out, unit-tested.
- No AI inference anywhere in rule evaluation; AI may only EXPLAIN a card afterwards, never compute or change its risk.
- Cut line honored: R04/R05 may be cut under time pressure; R01/R02/R03/R06 never.

# Procedure

1. Read the approved matrix and glossary; map each of R01-R07 to one pure function over confirmed records.
2. Implement the precedence rule: highest level wins, all matched rule ids listed on the item.
3. Attach evidence (source reference) and the matrix's alert wording plus a next action to every alert.
4. Wire evaluation into the Pulse data path; assert no scheduler or background job exists.
5. Unit tests: at least one per implemented rule plus the two UAT radar cases (one dependency blocking two tasks -> high; stale task over 3 days -> watch) and a draft-record negative (never alerts).

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `RULE_ENGINE_SPEC.yaml`
- `RULE_ENGINE_TEST_VECTORS.json`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Draft (unconfirmed) records leak into rule evaluation and produce alerts the reviewer never approved.
- Risk level computed or "adjusted" by an LLM call, making alerts non-reproducible and unauditable.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.
- Do not add AI inference or severity judgement to any rule.
- Do not require a deadline for a blocker to exist — that rule was superseded by CR-011.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/implement-deterministic-rule-engine/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/implement-deterministic-rule-engine/tests
python tools/validate_skill_pack.py --skill implement-deterministic-rule-engine
```

A valid example must pass and the invalid example must fail. For `APPROVED` or `PASS`, source references and verification commands/tests/evidence must be non-empty.

# Exit Criteria

- All required artifacts exist at the approved output location.
- The primary artifact validates against this skill's schema.
- All seven rules (or the approved cut set) pass their unit tests deterministically, including both UAT radar cases and the draft-record negative.
- Precedence produces highest-level-wins with all matched rules listed.
- No scheduler, poller, or AI call exists in the rule path.

# Handoff to Next Skill

After this skill passes its artifact, dependency, and verification gates, invoke `render-operations-pulse`.

# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
