"""Hậu kiểm CR-015 — PATCH/DELETE /records/{kind}/{id} + auto-commit ở extract.

Human oversight sau CR-015 = hậu kiểm: sửa/xóa record ĐÃ vào memory, audit đầy đủ.
Gọi thẳng hàm router (không TestClient — tránh startup retry Postgres).
"""
import uuid
from datetime import datetime, timezone

import pytest
from fastapi import HTTPException

from app import llm_client
from app.models import Action, AuditLog, Blocker, Task
from app.routers.extract import extract_update
from app.routers.records import delete_record, update_record
from app.schemas import ExtractionResult, ExtractRequest, RecordPatch

SOURCE = "Form đăng ký chưa mở được vì còn chờ poster final từ team Design."

# fixture `db` (Postgres pgvector) nằm ở tests/conftest.py


def _confirmed_task(db, title="Mở form đăng ký") -> uuid.UUID:
    t = Task(title=title, status="blocked", source_quote="q", state="confirmed",
             confirmed_at=datetime.now(timezone.utc), confirmed_by="system:auto")
    db.add(t)
    db.commit()
    return t.id


def _confirmed_blocker(db, title="Chờ poster") -> uuid.UUID:
    b = Blocker(title=title, type="external_dependency", affected_work="Mở form",
                source_quote="q", state="confirmed",
                confirmed_at=datetime.now(timezone.utc), confirmed_by="system:auto")
    db.add(b)
    db.commit()
    return b.id


# --- auto-commit ở extract (đầu vào của hậu kiểm) ----------------------------

def test_extract_auto_commit_ghi_audit_mode_auto(db, monkeypatch):
    # actor kwarg: khớp chữ ký thật llm_client.extract (d0c8887)
    monkeypatch.setattr(llm_client, "extract", lambda content, actor=None: (ExtractionResult(
        summary="s",
        tasks=[{"title": "Mở form đăng ký", "status": "blocked",
                "source_quote": "Form đăng ký chưa mở được"}],
    ), "scripted", "req-1"))

    resp = extract_update(ExtractRequest(content=SOURCE), db)

    rows = db.query(AuditLog).filter(AuditLog.event == "extraction_confirmed").all()
    assert len(rows) == 1, "auto-commit phải ghi audit cùng transaction"
    assert '"mode": "auto"' in rows[0].detail
    assert str(resp.record_ids["tasks"][0]) in rows[0].detail


def test_extract_khong_record_nao_thi_khong_audit_confirm(db, monkeypatch):
    """Mọi fact rớt evidence gate → không có gì auto-commit → không đẻ audit row rỗng."""
    monkeypatch.setattr(llm_client, "extract", lambda content, actor=None: (ExtractionResult(
        summary="s",
        tasks=[{"title": "Bịa", "status": "todo", "source_quote": "câu không có trong nguồn"}],
    ), "scripted", "req-1"))

    resp = extract_update(ExtractRequest(content=SOURCE), db)

    assert resp.record_ids == {"tasks": [], "blockers": [], "decisions": []}
    assert db.query(AuditLog).filter(AuditLog.event == "extraction_confirmed").count() == 0


# --- PATCH: sửa field nghiệp vụ ----------------------------------------------

def test_patch_sua_field_va_ghi_audit(db):
    tid = _confirmed_task(db)
    out = update_record("tasks", tid, RecordPatch(owner="Đông", status="in_progress"), db)

    assert out["updated"] == ["owner", "status"]
    assert out["record"]["owner"] == "Đông"
    db.expire_all()
    assert db.get(Task, tid).owner == "Đông"

    rows = db.query(AuditLog).filter(AuditLog.event == "record_updated").all()
    assert len(rows) == 1
    assert "owner" in rows[0].detail and str(tid) in rows[0].detail


def test_patch_khong_doi_gi_khong_audit(db):
    """Idempotent: patch giá trị y hệt → no-op, không đẻ audit row."""
    tid = _confirmed_task(db)
    update_record("tasks", tid, RecordPatch(status="in_progress"), db)
    out = update_record("tasks", tid, RecordPatch(status="in_progress"), db)

    assert out["updated"] == []
    assert db.query(AuditLog).filter(AuditLog.event == "record_updated").count() == 1


def test_patch_field_khong_thuoc_kind_bi_422(db):
    """affected_work là field của blocker — patch lên task phải bị chặn, không sửa nửa chừng."""
    tid = _confirmed_task(db)
    with pytest.raises(HTTPException) as e:
        update_record("tasks", tid, RecordPatch(title="Đổi tên", affected_work="x"), db)
    assert e.value.status_code == 422
    db.expire_all()
    assert db.get(Task, tid).title == "Mở form đăng ký", "422 thì title cũng không được đổi"


def test_patch_id_khong_ton_tai_404(db):
    with pytest.raises(HTTPException) as e:
        update_record("tasks", uuid.uuid4(), RecordPatch(title="x"), db)
    assert e.value.status_code == 404


# --- DELETE: gỡ record sai ----------------------------------------------------

def test_delete_xoa_record_va_ghi_audit(db):
    bid = _confirmed_blocker(db)
    out = delete_record("blockers", bid, db)

    assert out["deleted"] == bid
    db.expire_all()
    assert db.get(Blocker, bid) is None
    assert db.query(AuditLog).filter(AuditLog.event == "record_deleted").count() == 1


def test_delete_blocker_go_fk_action_truoc(db):
    """Action follow-up trỏ blocker bị xóa → action sống tiếp, link về None (không vỡ FK)."""
    bid = _confirmed_blocker(db)
    a = Action(title="Follow up poster", assignee="Đông", due_date_text="18/07",
               linked_blocker_id=bid)
    db.add(a)
    db.commit()

    delete_record("blockers", bid, db)

    db.expire_all()
    assert db.get(Action, a.id).linked_blocker_id is None


def test_delete_id_khong_ton_tai_404(db):
    with pytest.raises(HTTPException) as e:
        delete_record("blockers", uuid.uuid4(), db)
    assert e.value.status_code == 404
