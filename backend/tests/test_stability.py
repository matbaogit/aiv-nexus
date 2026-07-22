"""Ổn định tầng API (review 18/07): budget thời gian call LLM + 500 không lộ stacktrace.

Chạy offline không cần Postgres:
  PYTHONPATH=backend:. backend/.venv/bin/python -m pytest backend/tests/test_stability.py --noconftest -q
(cần repo root trong path vì app.main import llm/ của Đông)
"""
import time

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.llm_client import LlmTimeout, call_with_budget
from app.main import unhandled_error

# --- call_with_budget --------------------------------------------------------


def test_budget_tra_ket_qua_khi_nhanh():
    assert call_with_budget(lambda: 42, 5.0) == 42


def test_budget_truyen_args_kwargs():
    assert call_with_budget(lambda a, b=0: a + b, 5.0, 40, b=2) == 42


def test_budget_nem_llm_timeout_khi_qua_han():
    """Hàm treo 2s, budget 0.2s → LlmTimeout trong ~budget, KHÔNG chờ hàm xong."""
    t0 = time.monotonic()
    with pytest.raises(LlmTimeout):
        call_with_budget(time.sleep, 0.2, 2.0)
    assert time.monotonic() - t0 < 1.0, "request phải được trả lời trong ~budget"


def test_budget_giu_nguyen_exception_goc():
    """Lỗi provider (không phải timeout) phải truyền nguyên vẹn cho caller xử lý."""
    def boom():
        raise ValueError("provider hỏng")
    with pytest.raises(ValueError, match="provider hỏng"):
        call_with_budget(boom, 5.0)


# --- 500 không lộ stacktrace -------------------------------------------------


def test_500_khong_lo_stacktrace_khong_lo_duong_dan():
    """Lỗi ngoài dự kiến → JSON một câu tiếng Việt; traceback CHỈ nằm trong log server.

    Dùng app con + đúng handler thật (app.main.unhandled_error) — không cần DB.
    """
    app = FastAPI()
    app.add_exception_handler(Exception, unhandled_error)

    @app.get("/no")
    def no():
        raise RuntimeError("bí mật nội bộ: /home/coder/secret.py dòng 7")

    client = TestClient(app, raise_server_exceptions=False)
    r = client.get("/no")

    assert r.status_code == 500
    assert r.json() == {"detail": "Hệ thống gặp lỗi ngoài dự kiến. Vui lòng thử lại."}
    body = r.text
    for leak in ("Traceback", "RuntimeError", "bí mật nội bộ", ".py", "/home/"):
        assert leak not in body, f"500 lộ nội dung kỹ thuật: {leak!r}"


def test_500_handler_ghi_log_server(caplog):
    """Fail-soft không được câm: traceback phải vào log để trực chiến 21:30 còn debug."""
    app = FastAPI()
    app.add_exception_handler(Exception, unhandled_error)

    @app.get("/no")
    def no():
        raise RuntimeError("lỗi cần thấy trong log")

    client = TestClient(app, raise_server_exceptions=False)
    with caplog.at_level("ERROR"):
        client.get("/no")
    assert any("unhandled" in rec.message for rec in caplog.records)
