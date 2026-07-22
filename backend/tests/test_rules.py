"""Unit test rule engine R01–R07 — owner: Lâm (BA/04 §5–7, matrix docs/BA/03 + CR-013).

evaluate() là hàm THUẦN trên thuộc tính ORM → test bằng object nhẹ (SimpleNamespace),
KHÔNG cần DB. Truyền now= mốc cố định (models.py ghi chú 5: cấm now() trần, R03/R06/R07
lệch ngày chấm). Phủ: 4 tình huống seed + ca âm + precedence + xác định (determinism).

Ánh xạ mốc theo BA/04 §2 với T = ngày demo (18/07/2026):
  T-5 stale (R04) · T-2/T-1 quá hạn (R07/R06) · T+1 sắp hạn (R03) · T+14 còn xa (ca âm).
"""
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.rules.engine import evaluate

NOW = datetime(2026, 7, 18, 12, 0, 0, tzinfo=timezone.utc)  # T — mốc demo cố định


def _task(status="todo", deadline_at=None, last_update_at=NOW, owner="Ai đó",
          deadline_text=None, title="task", created_at=NOW):
    return SimpleNamespace(
        id=uuid.uuid4(), title=title, status=status, owner=owner,
        deadline_at=deadline_at, deadline_text=deadline_text,
        last_update_at=last_update_at, source_quote="q", created_at=created_at)


def _blocker(affected_work="Việc A", dependency_owner_or_team="Design",
             deadline_at=None, title="blocker", created_at=NOW):
    return SimpleNamespace(
        id=uuid.uuid4(), title=title, affected_work=affected_work,
        dependency_owner_or_team=dependency_owner_or_team, deadline_at=deadline_at,
        source_quote="q", suggested_action="làm gì đó", created_at=created_at)


def _by_id(cards, item_id):
    return next(c for c in cards if c.item_id == item_id)


# ── R02: blocker chặn ≥2 việc → High, precedence nuốt R01, giữ ĐỦ danh sách rule ──
def test_r02_chokepoint_high_keeps_all_matched_rules():
    b = _blocker(affected_work="Mở form; Truyền thông; Tuyển volunteer")  # 3 việc (B-01 sống)
    (card,) = evaluate([], [b], now=NOW)
    assert card.level == "high"
    assert set(card.rules) == {"R01", "R02"}          # cả hai match, không mất R01
    assert card.item_kind == "blocker"


# ── R01 mở rộng (Lead 18/07, CR sửa ma trận): task BỊ CHẶN (title khớp affected_work) → at_risk ──
def test_r01_blocked_task_elevated_to_at_risk():
    # task tự thân KHÔNG trúng rule nào (có owner, mới cập nhật, hạn còn xa) — nhưng bị blocker
    # chặn → phải nhả R01 at_risk (trước đây lọt, không lên card).
    t = _task(title="Thu problem statement", last_update_at=NOW, owner="Lan",
              deadline_at=datetime(2026, 8, 1, 5, 0, tzinfo=timezone.utc))  # hạn còn xa
    b = _blocker(affected_work="Thu problem statement", dependency_owner_or_team="Doanh nghiệp")
    task_card = _by_id(evaluate([t], [b], now=NOW), t.id)
    assert task_card.level == "at_risk"
    assert "R01" in task_card.rules
    assert task_card.item_kind == "task"


def test_r01_blocked_task_overrides_watch():
    # task stale (R04 watch) NHƯNG bị chặn → mức cao nhất thắng = at_risk, giữ đủ cả 2 rule.
    t = _task(title="Việc A", last_update_at=NOW - timedelta(days=5), owner="Lan",
              deadline_at=datetime(2026, 8, 1, 5, 0, tzinfo=timezone.utc))
    b = _blocker(affected_work="Việc A")  # default affected_work khớp title
    task_card = _by_id(evaluate([t], [b], now=NOW), t.id)
    assert task_card.level == "at_risk"
    assert {"R01", "R04"} <= set(task_card.rules)


# ── R01: MỌI loại blocker đang chặn ≥ At Risk (CR-013 mở rộng khỏi external/approval) ──
def test_r01_every_blocker_type_at_least_at_risk():
    b = _blocker(affected_work="Export danh sách volunteer")  # 1 việc, không deadline
    (card,) = evaluate([], [b], now=NOW)
    assert card.level == "at_risk"
    assert card.rules == ["R01"]


# ── R06: blocker quá hạn (hôm nay/đã qua) → High ──
def test_r06_overdue_blocker_high():
    b = _blocker(affected_work="Đặt in tài liệu", deadline_at=NOW - timedelta(days=1))
    (card,) = evaluate([], [b], now=NOW)
    assert card.level == "high"
    assert set(card.rules) == {"R01", "R06"}


# ── R03: task chưa done, hạn hôm nay/mai → At Risk ──
def test_r03_near_deadline_at_risk():
    t = _task(status="in_progress", deadline_at=NOW + timedelta(days=1), owner="Hà")
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "at_risk"
    assert card.rules == ["R03"]


# ── R04: task chưa done, không cập nhật > 3 ngày → Watch ──
def test_r04_stale_watch():
    t = _task(status="in_progress", deadline_at=NOW + timedelta(days=8),
              last_update_at=NOW - timedelta(days=5), owner="Trang")
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "watch"
    assert card.rules == ["R04"]


# ── R05: thiếu owner HOẶC thiếu hạn → Watch (hai nhánh) ──
def test_r05_missing_owner():
    t = _task(status="todo", owner=None, deadline_at=NOW + timedelta(days=10))
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "watch" and card.rules == ["R05"]


def test_r05_missing_deadline():
    t = _task(status="todo", owner="Minh", deadline_at=None, deadline_text=None)
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "watch" and card.rules == ["R05"]


# ── R07: task quá hạn hẳn, chưa done, KHÔNG blocker → High (ca T-14 sẽ lọt lưới R01–R06) ──
def test_r07_overdue_task_high_no_blocker():
    t = _task(status="todo", deadline_at=NOW - timedelta(days=2), owner="Dũng")
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "high"
    assert card.rules == ["R07"]


# ── CA ÂM bắt buộc (BA/04 T-15): việc bình thường → KHÔNG có card. Máy không hô bừa. ──
def test_negative_case_stays_silent():
    t = _task(status="todo", deadline_at=NOW + timedelta(days=14),
              last_update_at=NOW, owner="Thảo", deadline_text="còn xa")
    assert evaluate([t], [], now=NOW) == []


# ── Task done không bao giờ ra card (kể cả quá hạn) ──
def test_done_task_excluded():
    t = _task(status="done", deadline_at=NOW - timedelta(days=3), owner="Linh")
    assert evaluate([t], [], now=NOW) == []


# ── Precedence: item trúng nhiều rule → mức CAO NHẤT, danh sách rule GIỮ ĐỦ ──
def test_precedence_overdue_and_stale_takes_high():
    t = _task(status="blocked", deadline_at=NOW - timedelta(days=2),   # R07 high
              last_update_at=NOW - timedelta(days=5), owner="Dũng")     # + R04 watch
    (card,) = evaluate([t], [], now=NOW)
    assert card.level == "high"                       # high > watch
    assert set(card.rules) == {"R07", "R04"}          # không nuốt rule thấp hơn


# ── Xác định: cùng dữ liệu + cùng now → cùng kết quả (level, rules, thứ tự) ──
def test_deterministic_same_input_same_output():
    tasks = [_task(status="todo", deadline_at=NOW - timedelta(days=2), owner="D"),
             _task(status="in_progress", deadline_at=NOW + timedelta(days=1), owner="H")]
    blockers = [_blocker(affected_work="A; B"), _blocker(affected_work="C")]
    snap = lambda cards: [(c.level, tuple(c.rules), str(c.item_id)) for c in cards]
    assert snap(evaluate(tasks, blockers, now=NOW)) == snap(evaluate(tasks, blockers, now=NOW))


# ── Sắp xếp: high lên trước watch (kiểm precedence ở tầng danh sách) ──
def test_sort_high_before_watch():
    overdue = _task(status="todo", deadline_at=NOW - timedelta(days=2), owner="D")   # high
    stale = _task(status="todo", deadline_at=NOW + timedelta(days=9),
                  last_update_at=NOW - timedelta(days=5), owner="T")                  # watch
    cards = evaluate([stale, overdue], [], now=NOW)
    assert [c.level for c in cards] == ["high", "watch"]


# ── "hôm nay" theo NGÀY VN (+07), khớp seed: now=UTC vs now=+07 CÙNG INSTANT → cùng today ──
def test_today_uses_vn_date_consistent_across_input_tz():
    VN = timezone(timedelta(hours=7))
    vn_6am = datetime(2026, 7, 18, 6, 0, tzinfo=VN)              # VN 06:00 18/07
    utc_same = datetime(2026, 7, 17, 23, 0, tzinfo=timezone.utc)  # CÙNG instant, ngày UTC là 17
    assert vn_6am == utc_same
    # hạn 17/07 (VN): today=18 (VN) → 17 < today → R07 high. Nếu today lấy nhầm ngày UTC (17)
    # thì thành R03 at_risk (17<=17<=18) — test này bắt đúng lỗi lệch tz.
    dl = datetime(2026, 7, 17, 12, 0, tzinfo=VN)
    t = _task(status="todo", deadline_at=dl, last_update_at=vn_6am, owner="Vy")

    (card_vn,) = evaluate([t], [], now=vn_6am)
    (card_utc,) = evaluate([t], [], now=utc_same)

    assert card_vn.level == "high" and "R07" in card_vn.rules      # today là ngày VN (18/07)
    assert card_utc.level == card_vn.level and set(card_utc.rules) == set(card_vn.rules)
