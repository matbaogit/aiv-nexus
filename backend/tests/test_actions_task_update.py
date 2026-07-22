"""POST /actions + linked_task_id/task_patch — giao việc VÀ cập nhật task trong CÙNG transaction.

Gọi thẳng hàm router (pattern test_post_moderation) — fixture `db` Postgres ở conftest.py.
"""
import uuid
from datetime import datetime, timezone

import pytest
from fastapi import HTTPException

from app.models import Action, AuditLog, Task
from app.routers.actions import create_action
from app.schemas import ActionCreate, RecordPatch


def _task(db, **kw):
    base = dict(title="Mở form đăng ký", status="todo", owner=None, source_quote="q",
                state="confirmed", confirmed_at=datetime.now(timezone.utc),
                confirmed_by="system:auto")
    base.update(kw)
    t = Task(**base)
    db.add(t)
    db.commit()
    return t


def test_action_plus_task_patch_one_transaction(db):
    t = _task(db)
    resp = create_action(ActionCreate(
        title="Follow-up form", assignee="Lan", due_date_text="20/7", author="Nam",
        linked_task_id=t.id,
        task_patch=RecordPatch(owner="Lan", status="in_progress", deadline_text="20/7/2026"),
    ), db)

    assert resp["task_updated"] == ["deadline_at", "deadline_text", "owner", "status"]
    assert resp["task"]["owner"] == "Lan"  # read-back, không phải echo request

    db.expire_all()
    t2 = db.get(Task, t.id)
    assert t2.owner == "Lan" and t2.status == "in_progress"
    assert t2.deadline_at is not None  # CR-027 re-resolve chạy CẢ đường action

    events = [a.event for a in db.query(AuditLog).all()]
    assert "action_created" in events
    assert "record_updated" in events  # 2 vết audit, cùng transaction


def test_action_description_persisted(db):
    """CR-034: form 'Tạo việc cần làm' gửi mô tả → lưu vào actions.description."""
    create_action(ActionCreate(title="x", assignee="a", due_date_text="mai",
                               description="ghi chú từ form Pulse"), db)
    assert db.query(Action).one().description == "ghi chú từ form Pulse"


def test_no_patch_behaves_like_before(db):
    resp = create_action(ActionCreate(title="x", assignee="a", due_date_text="mai"), db)
    assert resp["task_updated"] == []
    assert "task" not in resp
    assert db.query(Action).count() == 1


def test_task_patch_requires_linked_task_id(db):
    with pytest.raises(HTTPException) as e:
        create_action(ActionCreate(title="x", assignee="a", due_date_text="mai",
                                   task_patch=RecordPatch(owner="Lan")), db)
    assert e.value.status_code == 422


def test_linked_task_must_exist(db):
    with pytest.raises(HTTPException) as e:
        create_action(ActionCreate(title="x", assignee="a", due_date_text="mai",
                                   linked_task_id=uuid.uuid4()), db)
    assert e.value.status_code == 404


def test_invalid_patch_field_atomic_no_orphan_action(db):
    # field của blocker trên task → 422, và action KHÔNG được tạo (cùng đậu cùng rớt)
    t = _task(db)
    with pytest.raises(HTTPException) as e:
        create_action(ActionCreate(title="x", assignee="a", due_date_text="mai",
                                   linked_task_id=t.id,
                                   task_patch=RecordPatch(affected_work="y")), db)
    assert e.value.status_code == 422
    db.rollback()
    assert db.query(Action).count() == 0
    db.expire_all()
    assert db.get(Task, t.id).status == "todo"  # task cũng không bị đụng
