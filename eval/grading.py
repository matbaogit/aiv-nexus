"""Chấm MỘT ca: ExtractionResult + expected → {case_id, passed, reasons[]}.

LUẬT HELD-OUT: reasons chỉ chứa nhãn/số đếm/tên enum — TUYỆT ĐỐI không chứa text
nguồn (kể cả giá trị field model trả về, vì source_quote đúng chính LÀ text nguồn).

source_quote-verbatim là GATE CỨNG (enforce-schema-evidence-gates): record được
đếm là "có" chỉ khi source_quote là substring nguyên văn của source_text.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from llm.schemas.extraction import ExtractionResult, TaskStatus

from eval.cases import EvalCase

_VALID_STATUS = {s.value for s in TaskStatus}


@dataclass(frozen=True)
class GradeResult:
    case_id: str
    passed: bool
    reasons: list[str] = field(default_factory=list)


def _verbatim(quote: str, source_text: str) -> bool:
    return bool(quote) and quote in source_text


def _grade_blocker_case(case: EvalCase, result: ExtractionResult, reasons: list[str]) -> None:
    if len(result.blockers) != 1:
        reasons.append(f"blockers={len(result.blockers)}, expected=1")
        return
    blocker = result.blockers[0]
    if blocker.type.value != case.expected_label:
        reasons.append(f"type={blocker.type.value}, expected={case.expected_label}")
    if not blocker.affected_work.strip():
        reasons.append("affected_work=empty")
    if not _verbatim(blocker.source_quote, case.source_text):
        reasons.append("source_quote=not-verbatim")


def _grade_negative_case(case: EvalCase, result: ExtractionResult, reasons: list[str]) -> None:
    if len(result.blockers) != 0:
        reasons.append(f"blockers={len(result.blockers)}, expected=0")

    if case.case_id in ("N1", "N2"):
        # Máy phải "thấy" chỗ mơ hồ: risk_or_concern / insufficient_evidence
        # không tạo record nhưng phải đi vào missing_information (BA/01 §5).
        if len(result.missing_information) == 0:
            reasons.append("missing_information=0, expected>=1")
    elif case.case_id == "N3":
        grounded = [
            c for c in result.completed_items if _verbatim(c.source_quote, case.source_text)
        ]
        if len(grounded) == 0:
            reasons.append("completed_items_grounded=0, expected>=1")
    elif case.case_id == "N4":
        grounded = [
            t
            for t in result.tasks
            if t.status.value in _VALID_STATUS and _verbatim(t.source_quote, case.source_text)
        ]
        if len(grounded) == 0:
            reasons.append("tasks_grounded=0, expected>=1")
    elif case.case_id == "N5":
        grounded = [
            d
            for d in result.decisions
            if _verbatim(d.source_quote, case.source_text)
            and (d.decided_by is None or d.decided_by in case.source_text)
        ]
        if len(grounded) == 0:
            reasons.append("decisions_grounded=0, expected>=1")
    else:
        reasons.append(f"case={case.case_id}, rule=unknown")


def grade_case(case: EvalCase, result: ExtractionResult) -> GradeResult:
    reasons: list[str] = []
    if case.case_id.startswith("B"):
        _grade_blocker_case(case, result, reasons)
    else:
        _grade_negative_case(case, result, reasons)
    return GradeResult(case_id=case.case_id, passed=not reasons, reasons=reasons)
