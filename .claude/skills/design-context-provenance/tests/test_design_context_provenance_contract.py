from pathlib import Path
import json
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]

def test_skill_files_and_frontmatter():
    text=(ROOT/'SKILL.md').read_text(encoding='utf-8')
    assert text.startswith('---\n')
    assert 'name: design-context-provenance' in text
    assert 'version: 1.3.2' in text
    for heading in ['# Purpose','# Required Inputs','# Preconditions','# Invariants','# Procedure','# Required Artifacts','# Verification','# Exit Criteria']:
        assert heading in text
    for rel in ['references/design-invariants.md','references/failure-modes.md','references/research-map.md','references/artifact-contract.md','schemas/artifact.schema.json','examples/valid.json','examples/invalid.json']:
        assert (ROOT/rel).exists(), rel

def test_valid_and_invalid_examples():
    schema=json.loads((ROOT/'schemas/artifact.schema.json').read_text())
    validator=Draft202012Validator(schema)
    valid=json.loads((ROOT/'examples/valid.json').read_text())
    invalid=json.loads((ROOT/'examples/invalid.json').read_text())
    assert list(validator.iter_errors(valid)) == []
    assert list(validator.iter_errors(invalid)) != []

def test_references_are_skill_specific():
    assert 'HARNESS-002' in (ROOT/'references/research-map.md').read_text()
    assert 'Vector similarity, recency, and repetition are relevance signals, not authority signals' in (ROOT/'references/design-invariants.md').read_text()


def test_schema_reconciliation_dependency_is_explicit():
    text=(ROOT/'SKILL.md').read_text(encoding='utf-8')
    assert 'reconcile-existing-runtime-schemas' in text
    assert 'CANONICAL_SCHEMA_REGISTER.yaml' in text
