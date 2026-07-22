from pathlib import Path
import importlib.util
import json
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]


def module():
    path = ROOT / 'scripts/reconcile_schemas.py'
    spec = importlib.util.spec_from_file_location('aiv_schema_reconcile', path)
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def valid():
    return json.loads((ROOT / 'examples/valid.json').read_text())


def field(name, semantic_id, type_='string', required=True, **kw):
    return {'name': name, 'semantic_id': semantic_id, 'type': type_, 'required': required, **kw}


def test_skill_files_frontmatter_and_handoff():
    text = (ROOT / 'SKILL.md').read_text(encoding='utf-8')
    assert text.startswith('---\n')
    assert 'name: reconcile-existing-runtime-schemas' in text
    assert 'version: 1.3.2' in text
    assert 'invoke `design-context-provenance`' in text
    for rel in [
        'references/design-invariants.md',
        'references/failure-modes.md',
        'references/research-map.md',
        'references/artifact-contract.md',
        'references/classification-guide.md',
        'schemas/artifact.schema.json',
        'examples/valid.json',
        'examples/invalid.json',
        'scripts/reconcile_schemas.py',
    ]:
        assert (ROOT / rel).exists(), rel


def test_valid_and_invalid_examples():
    schema = json.loads((ROOT / 'schemas/artifact.schema.json').read_text())
    validator = Draft202012Validator(schema)
    assert list(validator.iter_errors(valid())) == []
    invalid = json.loads((ROOT / 'examples/invalid.json').read_text())
    assert list(validator.iter_errors(invalid)) != []


def test_all_eight_classifications_are_reachable():
    m = module()
    c = field('claim_id', 'claim.id')
    assert m.classify_field(c, field('claim_id', 'claim.id')) == 'COMPATIBLE'
    assert m.classify_field(c, field('id', 'claim.id')) == 'NAMING_ADAPTER'
    assert m.classify_field(
        field('status', 'claim.status', enum=['PROPOSED', 'CONFIRMED']),
        field(
            'state',
            'claim.status',
            enum=['pending', 'accepted'],
            enum_mapping={'PROPOSED': 'pending', 'CONFIRMED': 'accepted'},
        ),
    ) == 'REPRESENTATION_ADAPTER'
    assert m.classify_field(field('trace_id', 'claim.trace', required=False), None) == 'ADDITIVE_CHANGE'
    assert m.classify_field(field('source_version', 'source.version', required=True), None) == 'MIGRATION_REQUIRED'
    assert m.classify_field(
        field('status', 'claim.status', model_write_allowed=False),
        field('state', 'claim.status', model_write_allowed=True),
    ) == 'POLICY_CONFLICT'
    assert m.classify_field(c, field('id', 'different.meaning')) == 'SEMANTIC_CONFLICT'

    sources = [
        {
            'path': 'a.md',
            'status': 'LOCKED',
            'may_define_semantics': True,
            'objects': {'Claim': {'fields': {'status': field('status', 'claim.status', enum=['PROPOSED'])}}},
        },
        {
            'path': 'b.md',
            'status': 'APPROVED',
            'may_define_semantics': True,
            'objects': {'Claim': {'fields': {'state': field('state', 'claim.status', enum=['PENDING'])}}},
        },
    ]
    conflicts = m.detect_locked_document_conflicts(sources)
    assert conflicts and conflicts[0]['classification'] == 'DECISION_REQUIRED'


def test_ready_gate_accepts_valid_and_blocks_unresolved_or_failed_proof():
    m = module()
    artifact = valid()
    ok, reasons = m.reconciliation_ready(artifact)
    assert ok and reasons == []

    artifact = valid()
    artifact['payload']['compatibility_matrix'][0]['blocking'] = True
    artifact['payload']['conformance']['round_trip_passed'] = False
    ok, reasons = m.reconciliation_ready(artifact)
    assert not ok
    assert any('blocking' in reason for reason in reasons)
    assert any('round-trip' in reason for reason in reasons)


def test_policy_semantic_and_decision_conflicts_block_p0():
    m = module()
    for classification in ['POLICY_CONFLICT', 'SEMANTIC_CONFLICT', 'DECISION_REQUIRED']:
        artifact = valid()
        mapping = artifact['payload']['compatibility_matrix'][0]
        mapping.update(
            classification=classification,
            blocking=True,
            resolution_status='DECISION_REQUIRED',
        )
        artifact['payload']['verdict']['unresolved_p0'] = 1
        ok, reasons = m.reconciliation_ready(artifact)
        assert not ok
        assert reasons
