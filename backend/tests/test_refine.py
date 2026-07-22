"""Test cho chat-refine mapping (records._refine_patch) — chọn field đúng, không đụng title.

Thuần model (không DB/mạng): dựng ExtractionResult giả → kiểm RecordPatch sinh ra.
Endpoint /refine đầy đủ (LLM + DB) test ở suite PG / smoke live.
"""
from app.routers.records import _REFINABLE, _refine_patch
from app.schemas import BlockerOut, DecisionOut, ExtractionResult, TaskOut


def test_refinable_excludes_title_every_kind():
    for kind, fields in _REFINABLE.items():
        assert "title" not in fields, kind


def test_task_refine_sets_details_not_title():
    r = ExtractionResult(summary="x", tasks=[TaskOut(
        title="Poster final", status="blocked", owner="Nam",
        deadline_text="thứ Sáu", source_quote="q")])
    patch = _refine_patch(r, "tasks").model_dump(exclude_unset=True)
    assert "title" not in patch                       # danh tính — không đổi qua refine
    assert patch == {"status": "blocked", "owner": "Nam", "deadline_text": "thứ Sáu"}


def test_empty_kind_returns_none():
    # tin nhắn không có task nào → None → endpoint trả 422, record không bị đụng
    assert _refine_patch(ExtractionResult(summary="x"), "tasks") is None


def test_blocker_refine_drops_empty_fields():
    r = ExtractionResult(summary="x", blockers=[BlockerOut(
        title="poster", type="approval", affected_work="in ấn",
        dependency_owner_or_team=None, deadline_text=None,
        suggested_action="", source_quote="q")])
    patch = _refine_patch(r, "blockers").model_dump(exclude_unset=True)
    assert patch == {"type": "approval", "affected_work": "in ấn"}   # None/"" bị loại


def test_decision_refine():
    r = ExtractionResult(summary="x", decisions=[DecisionOut(
        title="dời lịch", rationale="trùng hội trường", decided_by="chị Mai", source_quote="q")])
    patch = _refine_patch(r, "decisions").model_dump(exclude_unset=True)
    assert "title" not in patch
    assert patch == {"rationale": "trùng hội trường", "decided_by": "chị Mai"}


def test_title_only_extraction_is_noop_patch():
    # extract chỉ ra title → patch rỗng (không field nào set) → apply_record_patch no-op, không 422
    r = ExtractionResult(summary="x", tasks=[TaskOut(title="x", status="todo", source_quote="q")])
    patch = _refine_patch(r, "tasks").model_dump(exclude_unset=True)
    assert patch == {"status": "todo"}   # status là field bắt buộc của TaskOut → luôn có
