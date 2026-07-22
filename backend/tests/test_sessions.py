"""Offline test cho gom phiên (app.sessions.group_sessions) — thuần, không DB/mạng."""
from datetime import datetime, timedelta, timezone

from app.sessions import group_sessions


class _Row:
    """Giả AuditLog row (chỉ field group_sessions đọc)."""
    def __init__(self, ts, event="extraction_run", actor=None, detail=""):
        self.id = f"id-{ts.isoformat()}"
        self.event = event
        self.entity_type = None
        self.entity_id = None
        self.actor = actor
        self.provider = "gemini"
        self.created_at = ts
        self.detail = detail


T0 = datetime(2026, 7, 18, 9, 0, 0, tzinfo=timezone.utc)
USER = "demo@aiv.org"


def _rows(minutes):
    return [_Row(T0 + timedelta(minutes=m)) for m in minutes]


def test_gap_splits_into_two_sessions():
    # 0,5,10' liền nhau = 1 phiên; nhảy 60' = phiên 2 (gap mặc định 30').
    rows = _rows([0, 5, 10, 70, 72])
    sess = group_sessions(rows, USER)
    assert len(sess) == 2
    assert sess[0]["event_count"] == 3
    assert sess[1]["event_count"] == 2


def test_within_gap_is_one_session():
    rows = _rows([0, 20, 40, 55])  # mỗi bước ≤ 30' → 1 phiên liền
    sess = group_sessions(rows, USER)
    assert len(sess) == 1
    assert sess[0]["event_count"] == 4


def test_session_shape_and_stable_id():
    rows = _rows([0, 10])
    a = group_sessions(rows, USER)[0]
    b = group_sessions(rows, USER)[0]
    assert a["session_id"] == b["session_id"]  # ổn định, không random
    assert a["user"] == USER
    assert a["duration_s"] == 600
    assert set(a["events"][0]) >= {"id", "event", "actor", "provider", "created_at", "detail"}


def test_detail_json_parsed():
    rows = [_Row(T0, detail='{"source_id": "abc"}')]
    a = group_sessions(rows, USER)[0]
    assert a["events"][0]["detail"] == {"source_id": "abc"}


def test_empty():
    assert group_sessions([], USER) == []
