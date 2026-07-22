#!/usr/bin/env python3
from __future__ import annotations
from pathlib import Path
import argparse, json, re, sys, yaml
from jsonschema import Draft202012Validator

parser=argparse.ArgumentParser()
parser.add_argument('--root', default=None)
parser.add_argument('--skill', default=None)
args=parser.parse_args()
pack=Path(args.root) if args.root else Path(__file__).resolve().parents[1]
manifest_path=pack/'.claude/SKILL_MANIFEST.yaml'
errors=[]
if not manifest_path.exists(): errors.append('missing .claude/SKILL_MANIFEST.yaml')
manifest=yaml.safe_load(manifest_path.read_text()) if manifest_path.exists() else {}
skills=manifest.get('skills',[])
names=[s.get('name') for s in skills]
if len(names)!=len(set(names)): errors.append('duplicate skill names')
ids=[s.get('id') for s in skills]
if len(ids)!=len(set(ids)): errors.append('duplicate skill ids')
name_set=set(names)
for s in skills:
    for dep in s.get('depends_on',[]):
        if dep not in name_set: errors.append(f"{s['name']}: unresolved dependency {dep}")
# cycle check
adj={s['name']:s.get('depends_on',[]) for s in skills}
seen=set(); stack=set()
def visit(n):
    if n in stack: errors.append(f'dependency cycle at {n}'); return
    if n in seen: return
    stack.add(n)
    for d in adj.get(n,[]): visit(d)
    stack.remove(n); seen.add(n)
for n in adj: visit(n)
seq=manifest.get('sequence',[])
if seq!=names: errors.append('manifest sequence and skills order differ')
selected=[s for s in skills if not args.skill or s.get('name')==args.skill]
if args.skill and not selected: errors.append(f'unknown skill {args.skill}')
required_headings=['# Purpose','# Required Inputs','# Preconditions','# Invariants','# Procedure','# Required Artifacts','# Verification','# Exit Criteria']
for s in selected:
    d=pack/'.claude/skills'/s['name']
    required=['SKILL.md','schemas/artifact.schema.json','templates/primary_artifact.template.yaml','examples/valid.json','examples/invalid.json','references/design-invariants.md','references/failure-modes.md','references/research-map.md','references/artifact-contract.md','scripts/validate.sh']
    for rel in required:
        if not (d/rel).exists(): errors.append(f"{s['name']}: missing {rel}")
    if not (d/'SKILL.md').exists(): continue
    text=(d/'SKILL.md').read_text(encoding='utf-8')
    for pat,label in [(rf'^name: {re.escape(s["name"])}$','name'),(r'^description: .+$','description'),(rf'^version: {re.escape(str(manifest.get("pack_version","")))}$','version')]:
        if not re.search(pat,text,re.M): errors.append(f"{s['name']}: invalid {label}")
    for h in required_headings:
        if h not in text: errors.append(f"{s['name']}: missing heading {h}")
    # schema/examples
    try:
        schema=json.loads((d/'schemas/artifact.schema.json').read_text())
        valid=json.loads((d/'examples/valid.json').read_text())
        invalid=json.loads((d/'examples/invalid.json').read_text())
        v=Draft202012Validator(schema)
        if list(v.iter_errors(valid)): errors.append(f"{s['name']}: valid example fails schema")
        if not list(v.iter_errors(invalid)): errors.append(f"{s['name']}: invalid example unexpectedly passes")
    except Exception as e: errors.append(f"{s['name']}: schema/example parse error: {e}")
    tests=list((d/'tests').glob('test_*.py'))
    if not tests: errors.append(f"{s['name']}: no tests")
print(f"skills={len(selected)} total_manifest_skills={len(skills)} errors={len(errors)}")
for e in errors: print(' - '+e)
raise SystemExit(1 if errors else 0)
