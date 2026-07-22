# Skill-specific design invariants

- Pulse = risk cards (>=3 in demo) + confirmed items + next actions (CR-011 layout).
- Every card: risk level, ALL matched rule ids, evidence with source quote, next action.
- Risk comes from the rule engine only; AI explanation is a labeled add-on and can never
  compute, change, or reorder risk.
- Confirm gate: drafts never render; every fact traces to a source quote.
- Deterministic render for the same confirmed dataset.
