#!/usr/bin/env python3
from __future__ import annotations
from pathlib import Path
import argparse, importlib.util, json, re, yaml
from jsonschema import Draft202012Validator

ROOT=Path(__file__).resolve().parents[1]
SCHEMA=ROOT/'.claude/skills/reconcile-existing-runtime-schemas/schemas/artifact.schema.json'
HELPER=ROOT/'.claude/skills/reconcile-existing-runtime-schemas/scripts/reconcile_schemas.py'
SCHEMA_REF_RE=re.compile(r'^(SCHEMA-[A-Z0-9-]+)@(\d+\.\d+\.\d+)(?:#([A-Za-z0-9_.-]+))?$')


def load_helper():
    spec=importlib.util.spec_from_file_location('aiv_schema_reconcile',HELPER)
    mod=importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def resolve_path(value: str, artifact_path: Path) -> Path:
    p=Path(value)
    if p.is_absolute(): return p
    candidate=ROOT/p
    if candidate.exists(): return candidate
    return artifact_path.parent/p


def canonical_index(register: dict) -> dict[str, set[str]]:
    out={}
    for obj in (register.get('objects') or {}).values():
        ref=obj.get('schema_ref')
        if not ref: continue
        if ref in out:
            raise ValueError(f'duplicate canonical schema ref: {ref}')
        out[ref]=set((obj.get('fields') or {}).keys())
    return out


def validate_ref(ref: str, index: dict[str,set[str]], *, context: str) -> list[str]:
    errors=[]
    m=SCHEMA_REF_RE.fullmatch(ref or '')
    if not m:
        return [f'{context}: invalid canonical schema ref format: {ref}']
    base=ref.split('#',1)[0]
    field=ref.split('#',1)[1] if '#' in ref else None
    if base not in index:
        errors.append(f'{context}: canonical schema does not exist: {base}')
    elif field and field not in index[base]:
        errors.append(f'{context}: canonical field does not exist: {ref}')
    return errors


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('artifact')
    args=ap.parse_args()
    artifact_path=Path(args.artifact).resolve()
    data=yaml.safe_load(artifact_path.read_text(encoding='utf-8'))
    schema=json.loads(SCHEMA.read_text(encoding='utf-8'))
    errors=[]
    for err in sorted(Draft202012Validator(schema).iter_errors(data),key=lambda e:list(e.path)):
        errors.append(f"schema error at {list(err.path)}: {err.message}")
    if errors:
        for e in errors: print(e)
        return 1

    helper=load_helper()
    ok,reasons=helper.reconciliation_ready(data)
    errors.extend(f'gate error: {r}' for r in reasons)
    payload=data['payload']

    ranks=[x['rank'] for x in payload['source_precedence']]
    if ranks!=sorted(ranks) or len(ranks)!=len(set(ranks)):
        errors.append('source precedence ranks must be unique and sorted')
    for x in payload['source_precedence']:
        if x['source_kind']=='SKILL_REFERENCE' and x['may_define_semantics']:
            errors.append('skill references cannot define product semantics')

    canonical_path=resolve_path(payload['canonical_register']['path'],artifact_path)
    matrix_path=resolve_path(payload['verdict']['compatibility_matrix_path'],artifact_path)
    inventory_path=resolve_path(payload['existing_inventory']['path'],artifact_path)
    for p,label in [(canonical_path,'canonical register'),(matrix_path,'compatibility matrix'),(inventory_path,'runtime inventory')]:
        if not p.exists(): errors.append(f'{label} file does not exist: {p}')
    if errors:
        for e in errors: print('gate error: '+e)
        return 1

    register=yaml.safe_load(canonical_path.read_text(encoding='utf-8')) or {}
    try:index=canonical_index(register)
    except ValueError as e:
        errors.append(str(e)); index={}
    declared=set(payload['canonical_register']['object_refs'])
    if declared != set(index):
        errors.append(f'canonical object_refs differ from register: declared={sorted(declared)} register={sorted(index)}')

    mappings=payload['compatibility_matrix']
    ids=[m['mapping_id'] for m in mappings]
    if len(ids)!=len(set(ids)): errors.append('duplicate mapping IDs')
    adapter_tests={a['round_trip_test'] for a in payload['adapter_plan']}
    runtime_refs=set(payload['existing_inventory']['runtime_schema_refs'])
    migration_fields={field for m in payload['migration_plan'] for field in m['fields']}
    for mapping in mappings:
        errors.extend(validate_ref(mapping['canonical_ref'],index,context=mapping['mapping_id']))
        runtime_ref=mapping.get('runtime_ref')
        if runtime_ref:
            base_runtime=runtime_ref.split('#',1)[0]
            if not any(base_runtime.startswith(x.split('@',1)[0]+'@') or base_runtime==x for x in runtime_refs):
                # Inventory can contain versioned refs. The exact post-migration ref should normally be present.
                if base_runtime not in runtime_refs:
                    errors.append(f"{mapping['mapping_id']}: runtime ref is not in inventory: {runtime_ref}")
        cls=mapping['classification']
        if cls in {'NAMING_ADAPTER','REPRESENTATION_ADAPTER'}:
            if not set(mapping['test_ids']) & adapter_tests:
                errors.append(f"{mapping['mapping_id']}: lacks matching round-trip adapter test")
        if cls=='MIGRATION_REQUIRED':
            field=mapping['canonical_ref'].split('#')[-1]
            if field not in migration_fields and mapping['action'] not in {m['migration_id'] for m in payload['migration_plan']}:
                errors.append(f"{mapping['mapping_id']}: migration plan does not cover required field/action")

    for adapter in payload['adapter_plan']:
        errors.extend(validate_ref(adapter['canonical_ref'],index,context=adapter['adapter_id']))
        if set(adapter['directions']) != {'CANONICAL_TO_RUNTIME','RUNTIME_TO_CANONICAL'}:
            errors.append(f"{adapter['adapter_id']}: adapter must define both directions")
        if adapter['data_loss_allowed']:
            errors.append(f"{adapter['adapter_id']}: data loss is forbidden")

    matrix_file=yaml.safe_load(matrix_path.read_text(encoding='utf-8')) or {}
    file_mappings=matrix_file.get('mappings') or []
    if file_mappings != mappings:
        errors.append('compatibility matrix file differs from primary verdict payload')

    if payload['verdict']['canonical_register_path'] != payload['canonical_register']['path']:
        errors.append('verdict canonical path differs from canonical_register.path')

    if errors:
        for e in errors: print('gate error: '+e)
        return 1
    print('PASS: schema reconciliation verdict is implementation-ready')
    return 0

if __name__=='__main__':
    raise SystemExit(main())
