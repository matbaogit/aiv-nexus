"""DISP-CR025a: notification_candidates — projection risk cards → notification (offline, không DB).

RiskCard dựng tay; hàm THUẦN nên không cần fixture `db`. (conftest vẫn load nên chạy cần
TEST_DATABASE_URL test-DB, KHÔNG nexus.)
"""
import os
import sys

_HERE = os.path.abspath(os.path.dirname(__file__))
for _p in (os.path.dirname(_HERE), os.path.dirname(os.path.dirname(_HERE))):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import uuid  # noqa: E402

from app.notifications import notification_candidates  # noqa: E402
from app.rules.engine import RiskCard  # noqa: E402


def _card(level, title, alert, *, item_kind="task", item_id=None):
    return RiskCard(level=level, rules=["R0X"], item_kind=item_kind,
                    item_id=item_id or uuid.uuid4(), title=title, alert=alert,
                    source_quote="q")


def test_watch_excluded():
    assert notification_candidates([_card("watch", "T", "Chưa cập nhật")]) == []


def test_only_high_and_at_risk_kept():
    cards = [_card("high", "H", "a"), _card("at_risk", "A", "b"), _card("watch", "W", "c")]
    out = notification_candidates(cards)
    assert [n["level"] for n in out] == ["high", "at_risk"]   # 2 cái, watch loại


def test_high_sorted_before_at_risk():
    # input at_risk TRƯỚC high → output vẫn high trước
    out = notification_candidates([_card("at_risk", "A", "sắp hạn"),
                                   _card("high", "H", "quá hạn")])
    assert [n["level"] for n in out] == ["high", "at_risk"]


def test_title_id_source_link_shape():
    iid = uuid.uuid4()
    c = _card("high", "Mở form", "Đã quá hạn", item_kind="task", item_id=iid)
    (n,) = notification_candidates([c])
    # id namespaced "n:<kind>:<uuid>" (KHỚP FE mock.ts), KHÁC link.item_id (uuid thô)
    assert n["id"] == f"n:task:{iid}"
    assert n["level"] == "high"
    assert n["title"] == "Mở form — Đã quá hạn"        # "<title> — <alert>" deterministic
    assert n["source"] == "rule_engine"
    assert n["link"] == {"item_kind": "task", "item_id": str(iid)}
    assert n["id"] != n["link"]["item_id"]             # id ≠ item_id thô
    # KHÔNG set created_at/read ở đây (Đức lấy từ notification_state)
    assert "created_at" not in n and "read" not in n


def test_dedupe_by_id_no_double():
    iid = uuid.uuid4()
    out = notification_candidates([_card("high", "X", "a", item_id=iid),
                                   _card("high", "X", "a", item_id=iid)])
    assert len(out) == 1 and out[0]["id"] == f"n:task:{iid}"


def test_blocker_link_kind_and_namespaced_id():
    iid = uuid.uuid4()
    c = _card("high", "Chờ Design", "Một việc đang chặn 2 công việc khác",
              item_kind="blocker", item_id=iid)
    (n,) = notification_candidates([c])
    assert n["id"] == f"n:blocker:{iid}"
    assert n["link"] == {"item_kind": "blocker", "item_id": str(iid)}
