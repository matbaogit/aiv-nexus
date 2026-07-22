"""Trigger DB-level bất biến (owner: Lâm) — source_documents + audit_log.

docs/BA/01 §6: source immutable, audit append-only. Trước giờ chỉ enforce tầng app
(không có route sửa/xóa); ensure_immutability_triggers() thêm chốt chặn Postgres:
UPDATE/DELETE bị RAISE EXCEPTION ngay trong DB. Test trên PG thật (conftest).
"""
import pytest
from sqlalchemy.exc import DBAPIError

from app.models import AuditLog, SourceDocument, Task, ensure_immutability_triggers


@pytest.fixture
def guarded(db):
    ensure_immutability_triggers(db.get_bind())
    return db


def _add_source(db) -> SourceDocument:
    src = SourceDocument(type="status_update", content="update gốc", author="Linh")
    db.add(src)
    db.commit()
    return src


def test_source_update_rejected(guarded):
    src = _add_source(guarded)
    src.content = "sửa lịch sử"
    with pytest.raises(DBAPIError, match="immutable"):
        guarded.commit()
    guarded.rollback()


def test_source_delete_rejected(guarded):
    src = _add_source(guarded)
    guarded.delete(src)
    with pytest.raises(DBAPIError, match="immutable"):
        guarded.commit()
    guarded.rollback()


def test_audit_update_and_delete_rejected(guarded):
    log = AuditLog(event="seed_loaded", detail="{}")
    guarded.add(log)
    guarded.commit()

    log.detail = '{"sửa": true}'
    with pytest.raises(DBAPIError, match="immutable"):
        guarded.commit()
    guarded.rollback()

    guarded.delete(guarded.get(AuditLog, log.id))
    with pytest.raises(DBAPIError, match="immutable"):
        guarded.commit()
    guarded.rollback()


def test_inserts_still_allowed_and_tasks_editable(guarded):
    """INSERT hai bảng bất biến vẫn chạy; hậu kiểm task (records.py) không bị vạ lây."""
    _add_source(guarded)
    guarded.add(AuditLog(event="record_updated", detail="{}"))
    task = Task(title="Sửa được", status="todo", source_quote="q")
    guarded.add(task)
    guarded.commit()

    task.status = "done"           # PATCH hậu kiểm
    guarded.commit()
    guarded.delete(task)           # DELETE hậu kiểm
    guarded.commit()
    assert guarded.get(Task, task.id) is None


def test_idempotent_reapply(guarded):
    """Gọi lại ensure_immutability_triggers không lỗi (CREATE OR REPLACE)."""
    ensure_immutability_triggers(guarded.get_bind())
    src = _add_source(guarded)
    src.author = "ai đó"
    with pytest.raises(DBAPIError, match="immutable"):
        guarded.commit()
    guarded.rollback()
