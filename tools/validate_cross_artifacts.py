#!/usr/bin/env python3
from pathlib import Path
import yaml

ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'self_run/artifacts'
errors=[]


def load(name):
    path=A/name
    if not path.exists():
        errors.append(f'missing self-run artifact: {name}')
        return {}
    data=yaml.safe_load(path.read_text(encoding='utf-8')) or {}
    return data.get('payload',{})

boundary=load('design-harness-boundaries.yaml')
reconcile=load('reconcile-existing-runtime-schemas.yaml')
context=load('design-context-provenance.yaml')
state=load('design-run-state-machine.yaml')
cap=load('design-capability-contracts.yaml')
prompt=load('design-prompt-registry.yaml')
gate=load('enforce-schema-evidence-gates.yaml')
approval=load('implement-human-approval-gates.yaml')
idemp=load('design-idempotency-replay.yaml')
budget=load('design-budget-loop-guards.yaml')
recovery=load('classify-retry-recovery.yaml')
verify=load('implement-readback-verification.yaml')
trace=load('implement-trace-observability.yaml')
impl=load('implement-runtime-vertical-slice.yaml')
evals=load('build-fixture-evaluation-harness.yaml')
audit=load('audit-evidence-governed-harness.yaml')
rule=load('implement-deterministic-rule-engine.yaml')
pulse=load('render-operations-pulse.yaml')

# Architecture boundary.
if not str(boundary.get('runtime_profile','')).startswith('C_STATEFUL'):
    errors.append('runtime profile is not stateful deterministic Profile C')
cut=set(boundary.get('components',{}).get('cut',[]))
if not {'autonomous planner','multi-agent'} <= cut:
    errors.append('autonomous planner and multi-agent must be CUT')
if 'schema_reconciliation' not in set(boundary.get('components',{}).get('p0',[])):
    errors.append('schema reconciliation is not a P0 component')

# Schema reconciliation gate.
verdict=reconcile.get('verdict',{})
if verdict.get('status')!='PASS' or verdict.get('unresolved_p0')!=0:
    errors.append('schema reconciliation verdict is not PASS with zero unresolved P0')
if reconcile.get('open_decisions'):
    errors.append('schema reconciliation still has open decisions')
conf=reconcile.get('conformance',{})
if not conf.get('round_trip_passed'):
    errors.append('schema round-trip conformance did not pass')
if not conf.get('data_preservation_passed'):
    errors.append('schema migration data-preservation did not pass')
precedence=reconcile.get('source_precedence',[])
ranks=[x.get('rank') for x in precedence]
if ranks!=sorted(ranks) or len(ranks)!=len(set(ranks)):
    errors.append('schema source precedence ranks are not unique/sorted')
for src in precedence:
    if src.get('source_kind')=='SKILL_REFERENCE' and src.get('may_define_semantics'):
        errors.append('skill reference is incorrectly allowed to define semantics')
allowed={'COMPATIBLE','NAMING_ADAPTER','REPRESENTATION_ADAPTER','ADDITIVE_CHANGE','MIGRATION_REQUIRED','POLICY_CONFLICT','SEMANTIC_CONFLICT','DECISION_REQUIRED'}
for mapping in reconcile.get('compatibility_matrix',[]):
    if mapping.get('classification') not in allowed:
        errors.append(f"unknown schema classification: {mapping.get('mapping_id')}")
    if mapping.get('p0') and (mapping.get('blocking') or mapping.get('resolution_status') not in {'NOT_REQUIRED','VERIFIED'}):
        errors.append(f"unresolved P0 schema mapping: {mapping.get('mapping_id')}")
for rel in [
    'self_run/schema_reconciliation/output/00_SCHEMA_SOURCE_REGISTER.yaml',
    'self_run/schema_reconciliation/output/01_CANONICAL_SCHEMA_REGISTER.yaml',
    'self_run/schema_reconciliation/output/02_EXISTING_SCHEMA_INVENTORY.yaml',
    'self_run/schema_reconciliation/output/03_SCHEMA_CONFLICT_REPORT.md',
    'self_run/schema_reconciliation/output/04_SCHEMA_COMPATIBILITY_MATRIX.yaml',
    'self_run/schema_reconciliation/output/05_SCHEMA_ADAPTER_PLAN.md',
    'self_run/schema_reconciliation/output/06_SCHEMA_MIGRATION_PLAN.md',
    'self_run/schema_reconciliation/output/07_OPEN_SCHEMA_DECISIONS.md',
    'self_run/schema_reconciliation/output/08_SCHEMA_CONFORMANCE_TEST_PLAN.md',
    'self_run/schema_reconciliation/output/09_SCHEMA_RECONCILIATION_VERDICT.yaml',
]:
    if not (ROOT/rel).exists(): errors.append(f'missing schema reconciliation support artifact: {rel}')
canonical_ref=verdict.get('canonical_register_path')
compat_ref=verdict.get('compatibility_matrix_path')

# Downstream schema-reference adoption.
if context.get('canonical_schema_register_ref')!=canonical_ref:
    errors.append('context skill does not reference the canonical schema register')
if context.get('schema_compatibility_matrix_ref')!=compat_ref:
    errors.append('context skill does not reference the compatibility matrix')
if state.get('canonical_schema_register_ref')!=canonical_ref or state.get('schema_reconciliation_verdict')!='PASS':
    errors.append('state machine is not bound to PASS canonical schema reconciliation')
if cap.get('canonical_schema_register_ref')!=canonical_ref:
    errors.append('capability registry is not bound to canonical schema register')
if prompt.get('canonical_schema_register_ref')!=canonical_ref:
    errors.append('prompt registry is not bound to canonical schema register')
if gate.get('canonical_schema_register_ref')!=canonical_ref or gate.get('compatibility_matrix_ref')!=compat_ref:
    errors.append('schema/evidence gate does not use reconciliation outputs')
if gate.get('unresolved_p0_schema_conflicts')!=0 or not gate.get('round_trip_validation'):
    errors.append('schema/evidence gate did not enforce zero P0 conflict plus round-trip validation')
if impl.get('schema_reconciliation_verdict')!='PASS' or impl.get('canonical_schema_register_ref')!=canonical_ref:
    errors.append('runtime vertical slice is not gated by PASS reconciliation')

# Context and state.
if context.get('memory_boundaries',{}).get('organizational_memory')!='domain_store_only':
    errors.append('organizational memory must be domain-store only')
if not context.get('stable_locator',{}).get('created_before_chunking'):
    errors.append('stable locators must be created before chunking')
if 'WAITING_FOR_REVIEW' not in state.get('pause_states',[]):
    errors.append('missing human-review pause state')
if 'COMPLETED_REQUIRES_VERIFICATION' not in state.get('state_invariants',[]):
    errors.append('completion verification invariant missing')
for t in state.get('transitions',[]):
    if t.get('to')=='COMPLETED' and t.get('event')!='POSTCONDITIONS_PASS':
        errors.append('illegal transition to COMPLETED without postconditions')

# Capabilities and eval coverage.
caps=cap.get('capabilities',[])
ids=[c.get('id') for c in caps]
if len(ids)!=len(set(ids)): errors.append('duplicate capabilities')
available={c['id'] for c in caps if c.get('availability')=='AVAILABLE'}
covered=set()
for case in evals.get('eval_cases',[]): covered.update(case.get('capabilities',[]))
for cid in sorted(available-covered): errors.append(f'available capability without eval coverage: {cid}')
for c in caps:
    if c.get('type')=='AI' and c.get('side_effect'):
        errors.append(f"AI capability has side effect: {c['id']}")
    if c.get('type')=='WRITE':
        if not c.get('idempotency'): errors.append(f"write missing idempotency: {c['id']}")
        if not c.get('readback'): errors.append(f"write missing readback: {c['id']}")
    if c.get('id')=='operational_state.commit' and not c.get('approval'):
        errors.append('authoritative commit must require approval')
    if not c.get('input_schema_ref') or not c.get('output_schema_ref') or c.get('schema_reconciliation_status')!='VERIFIED':
        errors.append(f"capability lacks verified canonical schema refs: {c.get('id')}")

# Prompt registry.
for p in prompt.get('prompts',[]):
    pp=ROOT/p.get('file','')
    if not pp.exists(): errors.append(f"prompt file missing: {p.get('file')}")
    if not p.get('content_hash'): errors.append(f"prompt content hash missing: {p.get('id')}")
    if not p.get('input_schema_ref') or not p.get('output_schema_ref') or p.get('schema_compatibility')!='VERIFIED':
        errors.append(f"prompt lacks verified canonical schema refs: {p.get('id')}")

# Gates, approval, reliability, verification, trace.
if gate.get('authority_validation',{}).get('model_output_status')!='PROPOSED_ONLY':
    errors.append('model outputs are not restricted to PROPOSED')
required_binding={'organization_id','actor_id','action_type','claim_id','claim_version','canonical_args_hash'}
if not required_binding <= set(approval.get('binding_fields',[])):
    errors.append('approval binding is incomplete')
if approval.get('schema_reconciliation_verdict')!='PASS':
    errors.append('approval gate is not schema-reconciliation aware')
if idemp.get('key_basis')!='canonical_semantics_not_runtime_aliases':
    errors.append('idempotency keys are not based on canonical semantics')
if 'UNKNOWN' not in recovery.get('effect_dispositions',[]):
    errors.append('UNKNOWN effect disposition missing')
if 'readback' not in str(verify.get('unknown_effect_policy',{})).lower() and 'READ' not in str(verify.get('unknown_effect_policy',{})):
    errors.append('unknown-effect policy lacks readback/reconciliation')
if not verify.get('write_capabilities'):
    errors.append('no write capabilities covered by readback verification')
if not verify.get('round_trip_required') or verify.get('runtime_readback_adapter')!='ADAPTER-CLAIM-001':
    errors.append('read-back verification lacks canonical round-trip adapter')
if budget.get('budgets',{}).get('max_write_attempts',0) <= 0:
    errors.append('write-attempt budget missing')
required_trace={'event_id','run_id','organization_id','timestamp','event_type','correlation_id'}
if not required_trace <= set(trace.get('required_fields',[])):
    errors.append('trace required fields incomplete')
if 'raw_chain_of_thought' not in trace.get('redaction',{}):
    errors.append('trace redaction must explicitly exclude chain of thought')

# Repair feedback: gate envelope and recovery contract must be one format.
env_gate=set((gate.get('violation_envelope') or {}).get('fields',[]))
rfc=recovery.get('repair_feedback_contract') or {}
env_rec=set(rfc.get('envelope_fields',[]))
if not env_gate or env_gate!=env_rec:
    errors.append('gate violation envelope and repair feedback envelope differ')
matrix=rfc.get('retry_matrix') or {}
for k in ['parse_fail','semantic_fail','transport','provider_down','fatal']:
    if k not in matrix:
        errors.append(f'repair retry matrix missing class: {k}')
if not rfc.get('silent_heuristic_repair_forbidden'):
    errors.append('silent heuristic repair must be forbidden')

# Rule engine (CR-008) semantics.
if rule.get('input_scope')!='human_confirmed_claims_only':
    errors.append('rule engine must run on human-confirmed claims only')
if rule.get('time_anchor')!='reporting_period.end':
    errors.append('rule engine time anchor must be reporting_period.end')
if {'background_scanning','ai_inference','priority_recommendation'} - set(rule.get('forbidden_behaviors',[])):
    errors.append('rule engine forbidden behaviors incomplete')
if not rule.get('negative_cases'):
    errors.append('rule engine lacks the far-deadline negative case')

# Pulse (CR-010) structure.
section_ids=[s.get('id') for s in pulse.get('sections',[])]
if section_ids!=['confirmed_facts','approved_inferences','unresolved','action_required']:
    errors.append('pulse must have exactly the four approved sections in order')
if pulse.get('rule_engine_output_target')!='action_required':
    errors.append('rule engine output must live only in the action section')
if len((pulse.get('publication_gate') or {}).get('conditions',[]))<6:
    errors.append('pulse publication gate must keep six conditions')

if impl.get('implementation_status')!='PASS': errors.append('vertical slice implementation did not pass')
schema_audit=audit.get('schema_reconciliation')
if schema_audit!='PASS' and not (isinstance(schema_audit,dict) and schema_audit.get('verdict')=='PASS'): errors.append('final audit does not cover schema reconciliation')
if 'SCHEMA_RECONCILED' not in audit.get('invariant_coverage',[]): errors.append('schema reconciliation invariant missing from audit coverage')
if audit.get('verdict')!='PASS' or audit.get('readiness')!='PASS': errors.append('audit/readiness not PASS')

print(f'cross_artifact_errors={len(errors)}')
for e in errors: print(' - '+e)
raise SystemExit(1 if errors else 0)
