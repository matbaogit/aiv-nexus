"""CR-027: resolver tối thiểu deadline_text → deadline_at — offline, không DB.

Nguyên tắc: CHỈ ngày tường minh dd/mm(/yyyy); mốc tương đối TUYỆT ĐỐI không đoán → None.
Chạy: PYTHONPATH=backend:. backend/.venv/bin/python -m pytest backend/tests/test_deadline_resolver.py --noconftest -q
"""
from datetime import datetime, timezone

from app.deadline import resolve_deadline
from app.rules.engine import VN_TZ

ANCHOR = datetime(2026, 7, 18, 3, 0, tzinfo=timezone.utc)  # 10:00 +07 ngày 18/07/2026


def test_full_date():
    assert resolve_deadline("19/7/2026", ANCHOR) == datetime(2026, 7, 19, 12, 0, tzinfo=VN_TZ)


def test_no_year_uses_anchor_year():
    assert resolve_deadline("trước 25/8 nhé", ANCHOR) == datetime(2026, 8, 25, 12, 0, tzinfo=VN_TZ)


def test_two_digit_year_and_dash():
    assert resolve_deadline("hạn 19-7-26", ANCHOR) == datetime(2026, 7, 19, 12, 0, tzinfo=VN_TZ)


def test_dd_mm_order_vietnamese():
    # quy ước VN: 3/4 = ngày 3 THÁNG 4, không phải March 4
    assert resolve_deadline("3/4", ANCHOR) == datetime(2026, 4, 3, 12, 0, tzinfo=VN_TZ)


def test_relative_terms_never_guessed():
    for t in ("mai", "thứ 6 tuần sau", "cuối tháng", "trong tuần này", "sớm nhất có thể"):
        assert resolve_deadline(t, ANCHOR) is None


def test_invalid_or_empty():
    assert resolve_deadline("32/13", ANCHOR) is None
    assert resolve_deadline("", ANCHOR) is None
    assert resolve_deadline(None, ANCHOR) is None


def test_no_false_positive_on_quarter_or_long_digits():
    assert resolve_deadline("Q3/2025 mục tiêu", ANCHOR) is None
    assert resolve_deadline("mã 123/456789", ANCHOR) is None


def test_year_wrap_next_january():
    # nguồn viết tháng 12, hạn "5/1" = tháng 1 NĂM SAU (quá khứ >180 ngày → +1 năm)
    dec = datetime(2026, 12, 20, 3, 0, tzinfo=timezone.utc)
    assert resolve_deadline("5/1", dec) == datetime(2027, 1, 5, 12, 0, tzinfo=VN_TZ)


def test_naive_anchor_treated_as_vn():
    naive = datetime(2026, 7, 18, 10, 0)
    assert resolve_deadline("19/7", naive) == datetime(2026, 7, 19, 12, 0, tzinfo=VN_TZ)
