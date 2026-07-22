"""DISP-23: nối explain_pulse_card vào Pulse — test HELPER THUẦN, offline 100%.

KHÔNG dùng fixture `db` (conftest.py có landmine: default TEST_DATABASE_URL trỏ DB demo
`nexus` + drop_all → không chạm DB thật ở đây). Dựng RiskCard bằng tay, monkeypatch
explain_pulse_card → không cần LLM/cache/env. Chứng minh: top-N cap, fail-soft, không
ghi đè suggested_action gốc (DISP-11), list rỗng.
"""
import os
import sys

# backend không có .pth nối `llm`; thêm repo-root + backend vào path để import được dù
# chạy alone (`cd backend && pytest ...`). KHÔNG sửa conftest (dispatch cấm).
_HERE = os.path.abspath(os.path.dirname(__file__))          # backend/tests
for _p in (os.path.dirname(_HERE), os.path.dirname(os.path.dirname(_HERE))):  # backend, repo-root
    if _p not in sys.path:
        sys.path.insert(0, _p)

import uuid

from app.routers import pulse
from app.routers.pulse import PULSE_EXPLAIN_TOP_N, attach_explanations
from app.rules.engine import RiskCard


def _card(title: str, suggested_action: str | None = "hành động gốc") -> RiskCard:
    return RiskCard(
        level="high", rules=["R01", "R02"], item_kind="blocker",
        item_id=uuid.uuid4(), title=title,
        alert="Một việc đang chặn 2 công việc khác",
        source_quote=f"quote {title}", suggested_action=suggested_action)


def _fake_explain(explanation: str = "AI giải thích"):
    """explain_pulse_card giả — trả suggested_action KHÁC để chứng minh không bị ghi đè."""
    calls = []

    def fake(card, *, adapter=None):
        calls.append(card)
        return explanation, "AI-suggested-KHAC", "gemini", "rid-1"

    fake.calls = calls
    return fake


# (a) >3 card → chỉ top-3 có ai_explanation, còn lại None; chỉ 3 call
def test_only_top_n_explained(monkeypatch):
    assert PULSE_EXPLAIN_TOP_N == 3
    fake = _fake_explain()
    monkeypatch.setattr(pulse, "explain_pulse_card", fake)

    cards = [_card(f"C{i}") for i in range(5)]
    attach_explanations(cards)

    for c in cards[:3]:
        assert c.ai_explanation == "AI giải thích"
    for c in cards[3:]:
        assert c.ai_explanation is None
    assert len(fake.calls) == 3  # card ngoài top-N không chạm model


# (b) explain raise ở 1 card → không raise ra ngoài, card đó None, card khác OK
def test_fail_soft_one_card(monkeypatch):
    def fake(card, *, adapter=None):
        if card["title"] == "C1":
            raise RuntimeError("explain boom")
        return "OK", None, "gemini", "rid"

    monkeypatch.setattr(pulse, "explain_pulse_card", fake)
    cards = [_card("C0"), _card("C1"), _card("C2")]

    attach_explanations(cards)  # KHÔNG raise

    assert cards[0].ai_explanation == "OK"
    assert cards[1].ai_explanation is None   # card lỗi → giữ null
    assert cards[2].ai_explanation == "OK"


# (c) thành công → ai_explanation là str, suggested_action gốc KHÔNG đổi (DISP-11)
def test_suggested_action_not_overwritten(monkeypatch):
    monkeypatch.setattr(pulse, "explain_pulse_card", _fake_explain("giải thích X"))
    c = _card("C0", suggested_action="hành động gốc")

    attach_explanations([c])

    assert isinstance(c.ai_explanation, str) and c.ai_explanation == "giải thích X"
    assert c.suggested_action == "hành động gốc"   # AI không đụng field này


# (d) list rỗng → không lỗi, không call
def test_empty_list(monkeypatch):
    fake = _fake_explain()
    monkeypatch.setattr(pulse, "explain_pulse_card", fake)

    attach_explanations([])   # không raise

    assert fake.calls == []
