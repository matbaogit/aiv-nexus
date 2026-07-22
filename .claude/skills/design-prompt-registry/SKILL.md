---
name: design-prompt-registry
description: Create a versioned Markdown prompt registry with typed I/O, hashes, compatibility,
  and evaluation mappings.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-005
    category: prompts
    phase: design
    depends_on:
    - design-capability-contracts
---

> ✅ **CÒN HIỆU LỰC sau CR-011 (17/07 tối) — đọc kèm ánh xạ:** scope chuẩn = `docs/VAIC/MVP.md` + `docs/FEATURES/00_INDEX.md`; extraction contract = `docs/BA/02_extraction_contract.json`; entity chỉ còn `draft|confirmed` (KHÔNG event-sourcing/CAP-*/EVAL-*). Chỗ nào skill nhắc chi tiết kiến trúc cũ → bỏ chi tiết, giữ nguyên tắc.

# Purpose

Prevent prompt fragments from drifting across routers and make every model behavior reproducible and testable.

# When to Use

Use this skill only after its dependencies and locked inputs are available. Use Plan Mode for design phases; implementation phases may edit only approved/owned paths.

# Required Inputs

- `AI Architecture`
- `Evaluation Spec`
- `Canonical prompt files`
- `Capability contracts`
- `Approved CANONICAL_SCHEMA_REGISTER.yaml`
- `Approved Schema Compatibility Matrix`
- `Approved Canonical Schema Register`

# Preconditions

- Product direction and golden workflow are human-locked.
- Canonical project files take precedence over templates, drafts, and examples.
- Missing business decisions become explicit blockers.
- The 48-hour P0 scope and non-goals remain binding.
- Dependency artifacts listed in `.claude/SKILL_MANIFEST.yaml` are valid.
- Every prompt input/output contract must use canonical schema references and declare compatibility with capability versions.

# Invariants

- AI outputs remain proposed information until schema, evidence, authority, and human-governance gates pass.
- Canonical organizational state is separate from chat memory, raw documents, embeddings, and model summaries.
- Every material operational claim is addressable by a stable source locator.
- Every authoritative write is idempotent and verified by reading canonical state back.
- Retry and continuation budgets are bounded; recovery cannot duplicate side effects.
- Completion requires machine evidence, not a model assertion or successful HTTP status alone.
- A trace must identify the exact prompt content hash used for each model call.
- Every prompt declares canonical input/output schema refs and cannot depend on generic skill example schemas.

# Procedure

1. Resolve prompt input/output through approved canonical schema refs and record compatibility status.
2. Inventory extraction, entity resolution, assessment, clarification, chatbot, grounding, and Pulse prompts.
3. Define prompt ID, semantic version, Markdown path, content hash, model policy, input schema, and output schema.
4. Forbid hidden domain prompt fragments in endpoints, routers, or service code.
5. Define compatibility, rollback, and cache invalidation rules.
6. Map prompt versions to fixture/eval cases and trace fields.
# Decision Table

| Condition | Required behavior |
|---|---|
| A locked input is missing | Stop with BLOCKED status and identify the decision owner. |
| A proposal conflicts with canonical specs | Create a change request; never overwrite the locked contract silently. |
| A mechanism is unnecessary for P0 | Mark CUT or NOT_APPLICABLE; do not scaffold it. |
| Machine validation fails | Repair or return FAIL; never claim completion. |
| A human decision is required | Pause at the exact gate and name BA, Lead, AI Engineer, or capability owner. |

# Required Artifacts

- `PROMPT_REGISTRY.yaml`
- `PROMPT_VERSION_POLICY.md`
- `PROMPT_FILE_CHECKLIST.md`

The first artifact is the machine-validated primary artifact. Use the templates and schema in this skill directory; do not emit an empty generic envelope.

# Failure Modes

- Changing prompt content without changing its version/hash.
- One monolithic prompt performs retrieval, reasoning, answering, and validation.

# Anti-patterns

- Do not introduce autonomous planning, multi-agent delegation, self-reflection loops, or dynamic skill discovery for the MVP.
- Do not hard-code domain prompts inside routers or endpoint handlers.
- Do not let chatbot/thread memory mutate organizational state.
- Do not retry a non-idempotent or UNKNOWN-effect write without reconciliation.

# Verification

From the pack root:

```bash
python tools/validate_artifact.py .claude/skills/design-prompt-registry/schemas/artifact.schema.json <primary-artifact-path>
python -m pytest -q --import-mode=importlib .claude/skills/design-prompt-registry/tests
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

After this skill passes its artifact, dependency, and verification gates, invoke `enforce-schema-evidence-gates`.
# References

- `references/design-invariants.md`
- `references/failure-modes.md`
- `references/research-map.md`
- `references/artifact-contract.md`
