"""CR-025 — bảng notification_state (owner: Lâm). Test HỢP ĐỒNG bảng + constraint,
KHÔNG test route (route/upsert là của Đức — test mô phỏng đúng câu SQL Đức sẽ dùng
để hợp đồng không trôi).

CHỐT 18/07 chiều (Đông/Đức): "level đổi thì re-notify" → PK ghép (id, level):
mỗi mức leo thang là một notification mới; cùng (item, level) lặp lại thì KHÔNG.
"""
import uuid
from datetime import datetime, timezone

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.models import NotificationState, Task

NOW = datetime(2026, 7, 18, 12, 0, tzinfo=timezone.utc)


def _upsert(db, item_id, level="high", kind="task", first_seen=NOW):
    """Đúng câu upsert của route Đức: conflict target là PK ghép (id, level)."""
    db.execute(text(
        "INSERT INTO notification_state (id, level, item_kind, first_seen_at, read) "
        "VALUES (:id, :level, :kind, :seen, false) ON CONFLICT (id, level) DO NOTHING"),
        {"id": str(item_id), "level": level, "kind": kind, "seen": first_seen})
    db.commit()


# ── RE-NOTIFY khi leo thang: watch→at_risk→high = 3 row riêng, mỗi row unread + first_seen riêng ──
def test_level_escalation_creates_new_notification(db):
    item_id = uuid.uuid4()
    _upsert(db, item_id, level="watch", first_seen=NOW)
    _upsert(db, item_id, level="at_risk", first_seen=NOW.replace(hour=14))
    _upsert(db, item_id, level="high", first_seen=NOW.replace(hour=18))

    rows = db.query(NotificationState).filter(NotificationState.id == item_id).all()
    assert len(rows) == 3                               # mỗi mức một thông báo mới
    assert all(r.read is False for r in rows)
    assert {r.level for r in rows} == {"watch", "at_risk", "high"}


# ── KHÔNG re-notify cùng mức: hạ rồi leo lại đúng mức cũ → row cũ giữ, first_seen bất biến ──
def test_same_level_reappearance_keeps_first_seen(db):
    item_id = uuid.uuid4()
    _upsert(db, item_id, level="high", first_seen=NOW)
    _upsert(db, item_id, level="high", first_seen=NOW.replace(hour=20))  # leo lại high buổi tối

    rows = db.query(NotificationState).filter(NotificationState.id == item_id).all()
    assert len(rows) == 1                               # không nhân đôi
    assert rows[0].first_seen_at == NOW                  # giữ lần ĐẦU


# ── mark-read coherent: read=true bắt buộc kèm read_at (CHECK ép ở tầng DB) ──
def test_mark_read_requires_read_at(db):
    item_id = uuid.uuid4()
    _upsert(db, item_id, level="high")

    row = db.get(NotificationState, (item_id, "high"))
    row.read = True                                      # quên read_at
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()

    row = db.get(NotificationState, (item_id, "high"))
    row.read = True
    row.read_at = NOW
    db.commit()                                          # đủ cặp → OK
    assert db.get(NotificationState, (item_id, "high")).read is True


# ── enum CHECK: item_kind và level ngoài danh mục → chặn ──
def test_kind_and_level_enums_enforced(db):
    db.add(NotificationState(id=uuid.uuid4(), level="high", item_kind="decision"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()

    db.add(NotificationState(id=uuid.uuid4(), level="critical", item_kind="task"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


# ── state mồ côi vô hại: xóa task gốc, state còn nguyên (cố ý KHÔNG FK) ──
def test_orphan_state_survives_item_deletion(db):
    task = Task(title="Sắp bị xóa", status="todo", source_quote="q")
    db.add(task)
    db.commit()
    _upsert(db, task.id, level="high", kind="task")

    db.delete(task)
    db.commit()                                          # không FK → không nổ

    assert db.get(NotificationState, (task.id, "high")) is not None  # projection tự lo


# ── id do caller đưa, KHÔNG default: thiếu id phải nổ chứ không lặng lẽ tự sinh ──
def test_id_has_no_default(db):
    db.add(NotificationState(level="high", item_kind="task"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
