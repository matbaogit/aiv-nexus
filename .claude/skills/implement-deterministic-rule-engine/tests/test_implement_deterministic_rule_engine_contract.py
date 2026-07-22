from pathlib import Path
import json
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]

def test_skill_files_and_frontmatter():
    text=(ROOT/'SKILL.md').read_text(encoding='utf-8')
    assert text.startswith('---\n')
    assert 'name: implement-deterministic-rule-engine' in text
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

def test_skill_specific_contract():
    schema=json.loads((ROOT/'schemas/artifact.schema.json').read_text())
    p=schema['properties']['payload']['properties']
    assert p['input_scope']['const']=='confirmed_records_only'
    assert p['precedence']['const']=='highest_level_wins_list_all_matches'
    assert p['rules']['minItems']==6 and p['rules']['maxItems']==6
    assert set(p['rules']['items']['properties']['risk_level']['enum'])=={'watch','at_risk','high'}
    assert 'CR-011' in (ROOT/'references/research-map.md').read_text()
