"""CR-025 notifications — 2 route (Đức giao Lâm 18/07, Đức review).

GET  /notifications        (public — đọc, như /pulse): risk cards → candidates (Đông,
                           app/notifications.py) → upsert first-hit vào notification_state
                           (Lâm, models.py) → gắn created_at (=first_seen_at của MỨC này)
                           + read. Shape khớp FE types.ts NotificationsResponse.
POST /notifications/{nid}/read  (ghi — require_session): đánh dấu đã đọc MỌI mức chưa đọc
                           của item (FE chỉ gửi nid "n:<kind>:<uuid>", không gửi level —
                           notifications.contract.md); mức mới leo thang SAU đó sinh row
                           unread mới = re-notify đúng chốt 18/07.

Audit: notification_read (append-only). KHÔNG AI, KHÔNG LLM — deterministic từ engine.
"""
import json
import uuid as uuid_mod
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth import require_session
from ..db import get_db
from ..models import AuditLog, Blocker, NotificationState, Task
from ..notifications import notification_candidates
from ..rules.engine import evaluate

router = APIRouter(tags=["notifications"])


class NotificationLink(BaseModel):
    item_kind: str
    item_id: str


class NotificationItem(BaseModel):
    id: str
    level: str
    title: str
    source: str
    created_at: str          # ISO — first_seen_at của (item, level): lúc CHẠM mức này lần đầu
    read: bool
    link: NotificationLink


class NotificationsResponse(BaseModel):
    notifications: list[NotificationItem]
    unread_count: int


class MarkReadResponse(BaseModel):
    id: str
    read: bool


def _parse_nid(nid: str) -> tuple[str, uuid_mod.UUID]:
    """"n:<task|blocker>:<uuid>" → (kind, uuid). Sai format → 400 (id là contract, không đoán)."""
    parts = nid.split(":")
    if len(parts) == 3 and parts[0] == "n" and parts[1] in ("task", "blocker"):
        try:
            return parts[1], uuid_mod.UUID(parts[2])
        except ValueError:
            pass
    raise HTTPException(422, f"id thông báo không hợp lệ: {nid!r} (dạng đúng: n:<task|blocker>:<uuid>)")


@router.get("/notifications", response_model=NotificationsResponse)
def list_notifications(db: Session = Depends(get_db)):
    tasks = db.query(Task).filter(Task.state == "confirmed").all()
    blockers = db.query(Blocker).filter(Blocker.state == "confirmed").all()
    cands = notification_candidates(evaluate(tasks, blockers))

    # First-hit upsert theo PK ghép (id, level) — lần 2 trở đi DO NOTHING nên first_seen_at
    # bất biến (test_notification_state đóng đinh đúng câu SQL này).
    for c in cands:
        db.execute(text(
            "INSERT INTO notification_state (id, level, item_kind, first_seen_at, read) "
            "VALUES (:id, :level, :kind, :seen, false) ON CONFLICT (id, level) DO NOTHING"),
            {"id": c["link"]["item_id"], "level": c["level"],
             "kind": c["link"]["item_kind"], "seen": datetime.now(timezone.utc)})
    db.commit()

    states = {}
    ids = [uuid_mod.UUID(c["link"]["item_id"]) for c in cands]
    if ids:
        for row in db.query(NotificationState).filter(NotificationState.id.in_(ids)).all():
            states[(str(row.id), row.level)] = row

    items = []
    for c in cands:
        st = states.get((c["link"]["item_id"], c["level"]))
        if st is None:      # không thể xảy ra sau upsert — guard cho chắc, đừng 500 cả list
            continue
        items.append(NotificationItem(
            **c, created_at=st.first_seen_at.isoformat(), read=st.read))
    return NotificationsResponse(
        notifications=items,
        unread_count=sum(1 for i in items if not i.read))


@router.post("/notifications/{nid}/read", response_model=MarkReadResponse,
             dependencies=[Depends(require_session)])
def mark_notification_read(nid: str, db: Session = Depends(get_db)):
    kind, item_id = _parse_nid(nid)
    rows = db.query(NotificationState).filter(NotificationState.id == item_id).all()
    if not rows:
        raise HTTPException(404, "Chưa có thông báo nào cho item này (GET /notifications trước).")

    now = datetime.now(timezone.utc)
    marked = []
    for row in rows:
        if not row.read:
            row.read = True
            row.read_at = now       # CHECK ck_notif_read_coherent đòi cặp read+read_at
            marked.append(row.level)
    if marked:                      # idempotent: gọi lại khi đã đọc hết → không audit rác
        db.add(AuditLog(event="notification_read", entity_type=kind, entity_id=item_id,
                        detail=json.dumps({"id": nid, "levels": marked, "by": "human"})))
    db.commit()
    return MarkReadResponse(id=nid, read=True)
