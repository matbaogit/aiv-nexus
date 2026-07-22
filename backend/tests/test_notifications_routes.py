"""CR-025 — 2 route notifications (Lâm làm, Đức giao + review). Gọi thẳng hàm router
với fixture db (pattern test_search_compose), auth test riêng qua require_session.

Phủ: GET đẻ state first-hit + shape khớp FE (types.ts NotificationsResponse) · watch
không vào · refetch giữ first_seen/read · leo thang re-notify (unread mới) · mark-read
mọi mức + idempotent + audit · nid sai format 422 · item lạ 404.
"""
import json
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException

from app.models import AuditLog, Blocker, NotificationState, Task
from app.routers.notifications import list_notifications, mark_notification_read

NOW = datetime(2026, 7, 18, 12, 0, tzinfo=timezone.utc)


def _mk_blocker(db, n_affected=3, title="Chờ poster final"):
    """Blocker chặn n việc → R02 high (n≥2) hoặc R01 at_risk (n=1)."""
    b = Blocker(title=title, type="external_dependency",
                affected_work="; ".join(f"Việc {i}" for i in range(n_affected)),
                source_quote="q", state="confirmed", confirmed_at=NOW, confirmed_by="t")
    db.add(b)
    db.commit()
    return b


def _mk_watch_task(db):
    """Task thiếu owner → R05 watch — KHÔNG được vào notifications."""
    t = Task(title="Thiếu owner", status="todo", owner=None, source_quote="q",
             state="confirmed", confirmed_at=NOW, confirmed_by="t",
             deadline_at=NOW + timedelta(days=10))
    db.add(t)
    db.commit()
    return t


# ── GET: đẻ state first-hit, shape khớp FE, watch bị loại ──
def test_get_creates_state_and_matches_fe_shape(db):
    b = _mk_blocker(db)          # high (R01+R02)
    _mk_watch_task(db)           # watch — phải vắng mặt

    resp = list_notifications(db)

    assert resp.unread_count == 1
    (item,) = resp.notifications
    assert item.id == f"n:blocker:{b.id}"
    assert item.level == "high" and item.read is False
    assert item.source == "rule_engine"
    assert item.created_at                                 # ISO first_seen_at
    assert item.link.item_kind == "blocker" and item.link.item_id == str(b.id)
    assert db.get(NotificationState, (b.id, "high")) is not None  # state đã persist


# ── refetch: first_seen bất biến, read giữ nguyên, không nhân đôi ──
def test_refetch_keeps_first_seen_and_read(db):
    b = _mk_blocker(db)
    first = list_notifications(db).notifications[0].created_at

    mark_notification_read(f"n:blocker:{b.id}", db)
    resp2 = list_notifications(db)

    assert len(resp2.notifications) == 1
    assert resp2.notifications[0].created_at == first      # first-hit bất biến
    assert resp2.notifications[0].read is True
    assert resp2.unread_count == 0


# ── leo thang re-notify: at_risk đã đọc → thành high → notification MỚI unread ──
def test_escalation_renotifies_after_read(db):
    b = _mk_blocker(db, n_affected=1)                      # R01 at_risk
    list_notifications(db)
    mark_notification_read(f"n:blocker:{b.id}", db)
    assert list_notifications(db).unread_count == 0

    b.affected_work = "Việc 1; Việc 2; Việc 3"             # giờ R02 → high
    db.commit()

    resp = list_notifications(db)
    (item,) = resp.notifications                           # candidates: 1 card/item, mức cao nhất
    assert item.level == "high" and item.read is False     # row (id, high) MỚI = re-notify
    assert resp.unread_count == 1
    assert db.get(NotificationState, (b.id, "at_risk")).read is True  # mức cũ giữ lịch sử đã đọc


# ── mark-read: mọi mức chưa đọc của item + audit; gọi lại idempotent không audit rác ──
def test_mark_read_marks_all_levels_audits_once(db):
    b = _mk_blocker(db)
    list_notifications(db)

    out = mark_notification_read(f"n:blocker:{b.id}", db)
    assert out.read is True

    audits = db.query(AuditLog).filter(AuditLog.event == "notification_read").all()
    assert len(audits) == 1
    assert json.loads(audits[0].detail)["levels"] == ["high"]

    mark_notification_read(f"n:blocker:{b.id}", db)        # lần 2: đã đọc hết
    audits = db.query(AuditLog).filter(AuditLog.event == "notification_read").all()
    assert len(audits) == 1                                # không audit rác


# ── nid sai format → 422; item chưa từng thấy → 404 ──
def test_bad_nid_and_unknown_item(db):
    with pytest.raises(HTTPException) as e:
        mark_notification_read("n:decision:xxx", db)
    assert e.value.status_code == 422

    with pytest.raises(HTTPException) as e:
        mark_notification_read(f"n:task:{uuid.uuid4()}", db)
    assert e.value.status_code == 404


# ── DB rỗng: response rỗng hợp lệ, không nổ ──
def test_empty_db_returns_empty_list(db):
    resp = list_notifications(db)
    assert resp.notifications == [] and resp.unread_count == 0
