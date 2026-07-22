"""Residual tz vế deadline (hoàn tất fix 359f8fe): hạn rơi 00:00–06:59 VN — ngày UTC lệch -1.

PG session UTC trả deadline_at UTC-aware; trước fix, engine so `deadline_at.date()` (ngày UTC)
với `today` (ngày VN) → hạn "sáng sớm mai" bị coi là "hôm nay/đã qua" (R06/R07 oan).
Offline, không DB: PYTHONPATH=backend:. .venv pytest --noconftest.
"""
import uuid
from datetime import datetime, timezone
from types import SimpleNamespace

from app.rules.engine import VN_TZ, evaluate

NOW = datetime(2026, 7, 19, 8, 0, tzinfo=VN_TZ)  # today = 19/07 VN


def _task(**kw):
    base = dict(id=uuid.uuid4(), title="T", status="todo", owner="Lan", team=None,
                deadline_at=None, deadline_text="mai", source_quote="q",
                last_update_at=None, source_id=uuid.uuid4())
    base.update(kw)
    return SimpleNamespace(**base)


def _blocker(**kw):
    base = dict(id=uuid.uuid4(), title="B", affected_work="x", dependency_owner_or_team="A",
                deadline_at=None, source_quote="q", suggested_action=None,
                source_id=uuid.uuid4())
    base.update(kw)
    return SimpleNamespace(**base)


def test_r06_not_fired_for_early_morning_tomorrow_vn():
    # hạn 20/07 00:30 VN = 19/07 17:30 UTC → ngày UTC = hôm nay nhưng ngày VN = MAI.
    # Đúng: chưa tới hạn → R06 KHÔNG bắn (chỉ còn R01). Bug cũ: R06 bắn "Cần xử lý ngay" oan.
    b = _blocker(deadline_at=datetime(2026, 7, 19, 17, 30, tzinfo=timezone.utc))
    (card,) = evaluate([], [b], now=NOW)
    assert "R06" not in card.rules
    assert card.rules == ["R01"]


def test_r07_not_fired_for_deadline_today_early_morning_vn():
    # hạn 19/07 00:30 VN = 18/07 17:30 UTC → ngày VN = HÔM NAY (chưa qua hẳn).
    # Đúng: R03 "sắp tới hạn" (hôm nay), KHÔNG phải R07 "đã quá hạn". Bug cũ: R07 oan.
    t = _task(deadline_at=datetime(2026, 7, 18, 17, 30, tzinfo=timezone.utc))
    (card,) = evaluate([t], [], now=NOW)
    assert "R07" not in card.rules
    assert "R03" in card.rules


def test_naive_deadline_treated_as_vn():
    # datetime naive coi là giờ VN (đồng bộ cách evaluate xử lý `now` naive)
    t = _task(deadline_at=datetime(2026, 7, 19, 0, 30))  # 19/07 VN = hôm nay
    (card,) = evaluate([t], [], now=NOW)
    assert "R03" in card.rules
    assert "R07" not in card.rules
