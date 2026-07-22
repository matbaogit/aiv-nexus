---
name: render-operations-pulse
description: Render the Pulse as at least three rule-engine risk cards plus confirmed items
  and next actions, with evidence on every card and AI limited to explanation only.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-018
    category: presentation
    phase: implement
    depends_on:
    - implement-deterministic-rule-engine
---

# Purpose

Implement the Pulse as approved in CR-011 (supersedes the old four-section CR-010 layout): a risk-card view fed by the R01-R07 rule engine — at least three risk cards, each with risk level, matched rules, evidence and next action — plus confirmed items and next actions. Risk is computed by rules; AI may only add an explanation to a finished card. Draft records never appear.

# When to Use

Use this skill only after the deterministic rule engine passes, because the risk cards consume its output.

# Required Inputs

- `Approved 03_risk_rule_matrix.md (alert wording, risk levels)`
- `CR-011 change record (Pulse structure: risk cards + confirmed + next actions)`
- `Rule engine artifact (HARNESS-017)`
- `BA wording decisions (badges: Confirmed / Draft / No evidence)`

# Preconditions

- Product direction and golden workflow are human-locked.
- Canonical project files take precedence over templates, drafts, and examples.
- Missing business decisions become explicit blockers.
- The 48-hour P0 scope and non-goals remain binding.
- Dependency artifacts listed in `.claude/SKILL_MANIFEST.yaml` are valid.
- User-facing wording comes from the BA glossary; internal enums and technical codes never appear on screen.

# Invariants

- AI outputs remain proposed information until schema, evidence, authority, and human-governance gates pass.
- Canonical organizational state is separate from chat memory, raw documents, embeddings, and model summaries.
- Every material operational claim is addressable by a stable source locator.
- Every authoritative write is idempotent and verified by reading canonical state back.
- Retry and continuation budgets are bounded; recovery cannot duplicate side effects.
- Completion requires machine evidence, not a model assertion or successful HTTP status alone.
- The Pulse shows risk cards (at least three in the demo dataset), confirmed items, and next actions.
- Every risk card carries: risk level (watch / at_risk / high), ALL matched rule ids, evidence with source quote/link, and a suggested next action.
- Risk level on a card comes from the rule engine ONLY; AI may add an explanation string but can never compute, change, or reorder risk.
- Confirm gate: draft records never appear anywhere on the Pulse (badge rules: Confirmed / Draft / No evidence).
- Rendering is deterministic for the same confirmed dataset; no LLM in the render path except the clearly-marked explanation field.
- Every fact shown traces to a source quote.

# Procedure

1. Load confirmed records and rule-engine output for the current dataset.
2. Render risk cards sorted high > at_risk > watch; each card shows level, matched rule ids, evidence (source quote), and next action from the matrix wording.
3. Render confirmed items and next actions alongside the cards; enforce the confirm gate (no drafts).
4. If AI explanation is enabled, attach it as a separate, labeled field on the card — never let it alter level, wording of the alert, or ordering.
5. Negative cases: a draft record, a fact without source quote, and an AI-authored risk level must never render.

# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `PULSE_RENDER_CONTRACT.yaml`
- `PULSE_CARD_TEST_VECTORS.json`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- An LLM computes or edits a card's risk level, making the Radar unauditable.
- Draft records surface on the Pulse before human confirmation.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.
- Do not resurrect the old four-section layout — CR-011 replaced it with risk cards + confirmed + next actions.
- Do not let AI explanation text change the card's level, alert wording, or position.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/render-operations-pulse/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/render-operations-pulse/tests
python tools/validate_skill_pack.py --skill render-operations-pulse
```

A valid example must pass and the invalid example must fail. For `APPROVED` or `PASS`, source references and verification commands/tests/evidence must be non-empty.

# Exit Criteria

- All required artifacts exist at the approved output location.
- The primary artifact validates against this skill's schema.
- Demo dataset renders at least three risk cards with level, rule ids, evidence, next action.
- Confirm-gate negatives pass: drafts and quoteless facts never render.
- AI explanation, when present, is a labeled add-on that cannot alter rule output.

# Handoff to Next Skill

After this skill passes its artifact, dependency, and verification gates, invoke `build-fixture-evaluation-harness`.

# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
