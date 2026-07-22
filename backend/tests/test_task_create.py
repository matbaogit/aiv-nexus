"""POST /tasks (CR-032) — task NGƯỜI tạo từ form "Tạo mới công việc" (mockup BA; cột CR-031).

Gọi thẳng hàm router (pattern test_actions_task_update) — fixture `db` Postgres conftest.
Gate session của route đã cover ở test_auth._WRITE_CALLS.
"""
from datetime import datetime, timezone

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.models import AuditLog, Task
from app.routers.records import create_task, update_record
from app.schemas import RecordPatch, TaskCreate

START = datetime(2026, 7, 18, tzinfo=timezone.utc)


def _req(**kw):
    base = dict(title="Poster final", owner="Hà Nguyễn", start_at=START,
                deadline_text="19/07/2026",
                description="Hoàn thiện thiết kế poster theo feedback lần cuối.")
    base.update(kw)
    return TaskCreate(**base)


def test_create_confirmed_no_quote_readback_audit(db):
    resp = create_task(_req(author="Lâm"), db)

    assert resp["record"]["description"].startswith("Hoàn thiện")   # read-back, không echo
    row = db.get(Task, resp["id"])
    assert row.state == "confirmed" and row.confirmed_by == "Lâm"   # người nhập = nguồn sự thật
    assert row.status == "todo"           # form không có field trạng thái → default
    assert row.source_quote is None       # CR-031: task tạo tay không trích dẫn
    assert row.deadline_at is not None    # resolve từ dd/mm/yyyy, neo now
    assert row.start_at is not None
    assert "task_created_manual" in [a.event for a in db.query(AuditLog).all()]


def test_end_before_start_422_no_partial_row(db):
    with pytest.raises(HTTPException) as e:
        create_task(_req(deadline_text="17/07/2026"), db)
    assert e.value.status_code == 422
    assert db.query(Task).count() == 0    # validate trọn gói — không row nửa chừng


def test_same_day_ok(db):
    resp = create_task(_req(deadline_text="18/07/2026"), db)   # end == start: hợp lệ
    assert db.get(Task, resp["id"]).deadline_at is not None


def test_unresolvable_deadline_422(db):
    """Form hứa date picker — text không ra ngày phải 422, không nuốt im (mất hạn → R06/R07 câm)."""
    with pytest.raises(HTTPException) as e:
        create_task(_req(deadline_text="thứ Năm tuần sau"), db)
    assert e.value.status_code == 422


def test_contract_title_120_owner_required():
    with pytest.raises(ValidationError):
        _req(title="x" * 121)             # mockup counter /120
    with pytest.raises(ValidationError):
        TaskCreate(title="x", start_at=START, deadline_text="19/07/2026")  # thiếu owner


def test_patch_new_fields_and_last_update_bump(db):
    old = datetime(2026, 7, 10, tzinfo=timezone.utc)
    t = Task(title="Task AI", source_quote="q", state="confirmed",
             confirmed_at=old, confirmed_by="system:auto", last_update_at=old)
    db.add(t)
    db.commit()

    resp = update_record("tasks", t.id, RecordPatch(
        description="thêm mô tả hậu kiểm", start_at=START), db)

    assert sorted(resp["updated"]) == ["description", "start_at"]
    db.expire_all()
    t2 = db.get(Task, t.id)
    assert t2.description == "thêm mô tả hậu kiểm"
    assert t2.last_update_at > old        # CR-032: người sửa → R04 "lâu không cập nhật" tự lành
