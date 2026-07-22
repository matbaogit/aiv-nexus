"""CR-024: RiskCard mang tham chiếu sự kiện tạo (source_id/created_at/source_label) — offline, không DB.

Chạy: PYTHONPATH=backend:. backend/.venv/bin/python -m pytest backend/tests/test_pulse_source_meta.py --noconftest -q
"""
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.routers.pulse import _source_label, fill_source_labels
from app.rules.engine import VN_TZ, evaluate


class _StubQuery:
    def __init__(self, rows):
        self._rows = rows

    def filter(self, *a, **k):
        return self

    def all(self):
        return self._rows


class _StubDB:
    """DB giả cho fill_source_labels: query(...).filter(...).all() → rows đã cho (offline)."""
    def __init__(self, rows):
        self._rows = rows

    def query(self, model):
        return _StubQuery(self._rows)


def _blocker(**kw):
    base = dict(id=uuid.uuid4(), title="B", affected_work="x;y", dependency_owner_or_team="Team A",
                deadline_at=None, source_quote="q", suggested_action=None,
                created_at=datetime(2026, 7, 14, 2, 0, tzinfo=timezone.utc),
                source_id=uuid.uuid4())
    base.update(kw)
    return SimpleNamespace(**base)


def test_engine_propagates_source_id_only_not_created_at():
    # CR-024c: engine propagate source_id, KHÔNG created_at (row task/blocker không có cột đó
    # — Đức 08d5776). created_at do fill_source_labels điền từ SourceDocument sau evaluate.
    b = _blocker()
    cards = evaluate([], [b])
    assert cards, "R01 phải bắn cho mọi blocker"
    c = cards[0]
    assert c.source_id == b.source_id
    assert c.created_at is None       # engine KHÔNG set created_at (dù row có field — bỏ qua)
    assert c.source_label is None     # engine KHÔNG điền label — tầng API (pulse.py) điền


def test_engine_tolerates_rows_without_refs():
    # row cũ/test thiếu field vẫn chạy (getattr fail-soft) — additive đúng nghĩa
    b = SimpleNamespace(id=uuid.uuid4(), title="B", affected_work="",
                        dependency_owner_or_team=None, deadline_at=None,
                        source_quote="q", suggested_action=None)
    cards = evaluate([], [b])
    assert cards[0].source_id is None
    assert cards[0].created_at is None


def test_source_label_full():
    dt = datetime(2026, 7, 14, 2, 0, tzinfo=timezone.utc)  # = 09:00 +07 → 14/07
    # Lead 18/07: LOẠI NGUỒN · ngày dd/mm — bỏ "từ {tên}", giữ loại nguồn (grounding)
    assert _source_label("status_update", "Lan", dt) == "Cập nhật · 14/07"


def test_source_label_meeting_no_author():
    dt = datetime(2026, 7, 14, 2, 0, tzinfo=timezone.utc)
    assert _source_label("meeting_note", None, dt) == "Biên bản họp · 14/07"


def test_source_label_unknown_type_falls_back_to_nguon():
    # BA-D-012: loại lạ → "Nguồn", KHÔNG lộ enum thô; không ngày → không có " · "
    assert _source_label("email", None, None) == "Nguồn"


# BA-D-012 regression: 3 type hợp lệ khớp FE wording.ts; lạ/None → "Nguồn", KHÔNG lộ enum.
def test_source_label_ba_d_012_no_raw_enum_leak():
    dt = datetime(2026, 7, 14, 2, 0, tzinfo=timezone.utc)
    expected = {
        "status_update": "Cập nhật",
        "meeting_note": "Biên bản họp",
        "volunteer_briefing": "Ghi chú volunteer",
    }
    for stype, vn in expected.items():
        label = _source_label(stype, "Ngọc", dt)
        assert label.startswith(vn), f"{stype}: label {label!r} không bắt đầu bằng {vn!r}"
        assert stype not in label, f"lộ enum thô {stype!r} trong label {label!r}"
        assert "_" not in label, f"underscore (enum thô) trong label {label!r}"
        assert "Update" not in label  # không còn chữ tiếng Anh cũ
    # type lạ và None → "Nguồn", tuyệt đối không enum thô
    assert _source_label("volunteer_briefingX", None, None) == "Nguồn"
    assert _source_label(None, None, None) == "Nguồn"


def test_source_label_vn_date_boundary():
    # 22:00 UTC = 05:00 +07 HÔM SAU — ngày label phải theo VN, không theo UTC
    dt = datetime(2026, 7, 14, 22, 0, tzinfo=timezone.utc)
    assert _source_label("status_update", None, dt).endswith("15/07")  # dd/mm theo VN


# Fix hiển thị 18/07: card PHẢI mang owner + deadline_text — thiếu là UI tưởng "chưa gán"/
# "chưa lên lịch" dù record đầy đủ (bug report chiều 18/07).
def test_task_card_carries_owner_and_deadline_text():
    now = datetime(2026, 7, 18, 10, 0, tzinfo=timezone.utc)
    t = SimpleNamespace(id=uuid.uuid4(), title="T", status="todo", owner="Lan", team=None,
                        deadline_at=datetime(2026, 7, 19, 5, 0, tzinfo=timezone.utc),
                        deadline_text="19/7/2026", source_quote="q",
                        last_update_at=None, source_id=uuid.uuid4())
    (card,) = evaluate([t], [], now=now)
    assert "R03" in card.rules
    assert card.owner == "Lan"
    assert card.deadline_text == "19/07/26"  # HẠN = ngày dd/mm/yy resolve từ deadline_at (Lead 18/07)


def test_blocker_card_carries_deadline_text_not_owner():
    b = _blocker(deadline_at=datetime(2026, 7, 20, 5, 0, tzinfo=timezone.utc))  # 12:00 +07 → 20/07
    (card,) = evaluate([], [b])
    assert card.deadline_text == "20/07/26"  # HẠN = ngày dd/mm/yy resolve từ deadline_at
    assert card.owner is None  # blocker: bên phụ trách = dependency_owner_or_team (đã có field riêng)


# CR-024c: fill_source_labels điền created_at + source_label TỪ SourceDocument (không phải row).
def test_fill_source_labels_sets_created_at_from_source_document():
    src_id = uuid.uuid4()
    src_dt = datetime(2026, 7, 14, 2, 0, tzinfo=timezone.utc)  # 09:00 +07 → 14/07
    src = SimpleNamespace(id=src_id, type="status_update", author="Lan", created_at=src_dt)
    card = SimpleNamespace(source_id=src_id, source_label=None, created_at=None)
    card_null = SimpleNamespace(source_id=None, source_label=None, created_at=None)

    fill_source_labels(_StubDB([src]), [card, card_null])

    assert card.created_at == src_dt.isoformat()          # TỪ SourceDocument, không phải row
    assert card.source_label == "Cập nhật · 14/07"        # loại nguồn · dd/mm (Lead 18/07: bỏ "từ {tên}")
    assert card_null.created_at is None                   # source_id NULL → cả hai None
    assert card_null.source_label is None


def test_fill_source_labels_source_not_found_stays_none():
    # source_id có nhưng SourceDocument không thấy (đã xóa?) → fail-soft, cả hai None
    card = SimpleNamespace(source_id=uuid.uuid4(), source_label=None, created_at=None)
    fill_source_labels(_StubDB([]), [card])
    assert card.created_at is None and card.source_label is None


# Fix 18/07 tối: FE filter "Tạo hôm nay/hôm qua/tuần này" + sort "Tồn đọng" đọc
# created_days_ago (types.ts khai từ đầu — BE chưa gửi ⇒ filter luôn rỗng). Số NGÀY VN
# (không phải bucket 24h UTC); nguồn ghi ngày tương lai clamp về 0, không cho số âm ra FE.
def test_fill_source_labels_computes_created_days_ago_vn():
    now_vn = datetime.now(VN_TZ)

    def mk(dt):
        return SimpleNamespace(id=uuid.uuid4(), type="status_update", author="Lan",
                               created_at=dt)

    s_today, s_two, s_future = mk(now_vn), mk(now_vn - timedelta(days=2)), mk(now_vn + timedelta(days=3))
    cards = [SimpleNamespace(source_id=s.id, source_label=None, created_at=None,
                             created_days_ago=None)
             for s in (s_today, s_two, s_future)]

    fill_source_labels(_StubDB([s_today, s_two, s_future]), cards)

    assert [c.created_days_ago for c in cards] == [0, 2, 0]
