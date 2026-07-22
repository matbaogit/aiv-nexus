# Skill-specific design invariants

- Rules run ONLY over CONFIRMED records; drafts never alert (confirm gate).
- Exactly R01-R07 with watch/at_risk/high; matrix wording is verbatim from the approved BA artefact.
- Blockers do NOT require a deadline to exist (CR-011); deadlines only raise risk.
- Highest level wins; all matched rule ids listed.
- Every alert has evidence and a next action; engine is pure, deterministic, unit-tested.
- AI never computes or adjusts risk — it may only explain a finished card.
