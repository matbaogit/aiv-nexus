#!/usr/bin/env python3
from pathlib import Path
import json, sys, yaml
from jsonschema import Draft202012Validator

if len(sys.argv) != 3:
    print('usage: validate_artifact.py <schema.json> <artifact.json|yaml>')
    raise SystemExit(2)
schema_path=Path(sys.argv[1]); artifact_path=Path(sys.argv[2])
schema=json.loads(schema_path.read_text(encoding='utf-8'))
raw=artifact_path.read_text(encoding='utf-8')
data=json.loads(raw) if artifact_path.suffix.lower()=='.json' else yaml.safe_load(raw)
errors=sorted(Draft202012Validator(schema).iter_errors(data), key=lambda e:list(e.path))
# Semantic PASS/APPROVED gate: no unresolved HIGH/CRITICAL blocker.
if isinstance(data,dict) and data.get('status') in {'PASS','APPROVED'}:
    for b in data.get('blockers',[]):
        if b.get('status')=='OPEN' and b.get('severity') in {'HIGH','CRITICAL'}:
            errors.append(type('E',(),{'path':['blockers'],'message':'PASS/APPROVED cannot contain open HIGH/CRITICAL blockers'})())
if errors:
    print(f'FAIL: {artifact_path} ({len(errors)} errors)')
    for e in errors:
        print(' - ' + '.'.join(map(str,e.path)) + ': ' + e.message)
    raise SystemExit(1)
print(f'PASS: {artifact_path}')
