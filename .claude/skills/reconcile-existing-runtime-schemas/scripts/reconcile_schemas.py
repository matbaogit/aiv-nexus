#!/usr/bin/env python3
from __future__ import annotations
from pathlib import Path
from typing import Any
import argparse, json, yaml

CLASSIFICATIONS = {
    "COMPATIBLE", "NAMING_ADAPTER", "REPRESENTATION_ADAPTER", "ADDITIVE_CHANGE",
    "MIGRATION_REQUIRED", "POLICY_CONFLICT", "SEMANTIC_CONFLICT", "DECISION_REQUIRED",
}

BLOCKING_CLASSES = {"MIGRATION_REQUIRED", "POLICY_CONFLICT", "SEMANTIC_CONFLICT", "DECISION_REQUIRED"}


def _enum_set(field: dict[str, Any]) -> set[str]:
    return {str(v) for v in (field.get("enum") or [])}


def classify_field(canonical: dict[str, Any], runtime: dict[str, Any] | None) -> str:
    """Classify one canonical/runtime field pair without silently coercing semantics."""
    if runtime is None:
        return "MIGRATION_REQUIRED" if canonical.get("required", False) else "ADDITIVE_CHANGE"

    c_sem = canonical.get("semantic_id") or canonical.get("name")
    r_sem = runtime.get("semantic_id") or runtime.get("name")
    if c_sem != r_sem:
        return "SEMANTIC_CONFLICT"

    if canonical.get("model_write_allowed") is False and runtime.get("model_write_allowed") is True:
        return "POLICY_CONFLICT"

    c_enum, r_enum = _enum_set(canonical), _enum_set(runtime)
    enum_map = runtime.get("enum_mapping") or {}
    if c_enum != r_enum:
        if c_enum and r_enum and set(enum_map.keys()) >= c_enum and set(enum_map.values()) <= r_enum:
            return "REPRESENTATION_ADAPTER"
        return "SEMANTIC_CONFLICT"

    c_type, r_type = canonical.get("type"), runtime.get("type")
    representation_equivalent = bool(runtime.get("representation_equivalent"))
    if c_type != r_type:
        return "REPRESENTATION_ADAPTER" if representation_equivalent else "SEMANTIC_CONFLICT"

    if canonical.get("name") != runtime.get("name"):
        return "NAMING_ADAPTER"
    return "COMPATIBLE"


def detect_locked_document_conflicts(sources: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Return DECISION_REQUIRED conflicts between locked/approved semantic sources."""
    by_key: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for src in sources:
        if src.get("status") not in {"LOCKED", "APPROVED"} or not src.get("may_define_semantics", True):
            continue
        for obj_name, obj in (src.get("objects") or {}).items():
            for field_name, field in (obj.get("fields") or {}).items():
                semantic_id = field.get("semantic_id") or f"{obj_name}.{field_name}"
                by_key.setdefault((obj_name, semantic_id), []).append({"source": src.get("path"), "field": field})
    conflicts=[]
    for (obj_name, semantic_id), defs in by_key.items():
        signatures={json.dumps({
            "type": d["field"].get("type"),
            "required": d["field"].get("required", False),
            "enum": sorted(d["field"].get("enum") or []),
            "model_write_allowed": d["field"].get("model_write_allowed"),
        }, sort_keys=True) for d in defs}
        if len(signatures)>1:
            conflicts.append({
                "classification":"DECISION_REQUIRED",
                "object":obj_name,
                "semantic_id":semantic_id,
                "definitions":defs,
            })
    return conflicts


def reconciliation_ready(artifact: dict[str, Any]) -> tuple[bool, list[str]]:
    payload=artifact.get("payload") or {}
    reasons=[]
    verdict=payload.get("verdict") or {}
    if verdict.get("status")!="PASS": reasons.append("verdict is not PASS")
    if verdict.get("unresolved_p0")!=0: reasons.append("unresolved P0 mappings remain")
    if payload.get("open_decisions"): reasons.append("open schema decisions remain")
    conf=payload.get("conformance") or {}
    if not conf.get("round_trip_passed"): reasons.append("round-trip tests did not pass")
    if not conf.get("data_preservation_passed"): reasons.append("data-preservation tests did not pass")
    for mapping in payload.get("compatibility_matrix") or []:
        if not mapping.get("p0"):
            continue
        cls=mapping.get("classification")
        status=mapping.get("resolution_status")
        if cls in BLOCKING_CLASSES and status not in {"VERIFIED", "NOT_REQUIRED"}:
            reasons.append(f"{mapping.get('mapping_id')}: unresolved {cls}")
        if mapping.get("blocking"):
            reasons.append(f"{mapping.get('mapping_id')}: still marked blocking")
    return not reasons, reasons


def main() -> int:
    ap=argparse.ArgumentParser()
    ap.add_argument("artifact")
    args=ap.parse_args()
    path=Path(args.artifact)
    data=yaml.safe_load(path.read_text(encoding="utf-8"))
    ok,reasons=reconciliation_ready(data)
    print(json.dumps({"artifact":str(path),"ready":ok,"reasons":reasons},ensure_ascii=False,indent=2))
    return 0 if ok else 1

if __name__=="__main__":
    raise SystemExit(main())
