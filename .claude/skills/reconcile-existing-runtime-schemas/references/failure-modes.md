# Schema reconciliation failure modes

- A lower-precedence runtime schema silently becomes canonical.
- A Lead schema and Solution Pack schema disagree but Claude selects one without a decision record.
- `evidence_text` is treated as an exact locator even though it lacks source version and offsets.
- Runtime accepts `confirmed` from a model output while policy requires `PROPOSED` plus human approval.
- `BlockerCandidate` and confirmed blocker are merged, corrupting authority semantics.
- An adapter drops organization or version fields.
- A migration is marked approved without backfill, read-back, rollback/fallback, or data-preservation tests.
- Downstream skills re-declare canonical objects and drift from the approved register.
