# DoD (b) đọc theo CR-017: DEMO_LIVE=1 khóa theo AI_PRIMARY (Gemini tạm, FPT khi
# có key — đổi env, không sửa code) → bypass cache + driver active phải đúng là
# driver thật của primary (scripted cấm demo tuyệt đối) + meta bắt buộc có
# {provider, request_id} cho tầng API ghi audit + fallback bị khoá.
from __future__ import annotations

import pytest

from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import DemoLiveViolation, ProcessingFailure
from llm.tests.conftest import OK_JSON, FakeLiveDriver, base_kwargs


def test_demo_live_gemini_primary_runs_and_bypasses_cache(adapter_env, monkeypatch):
    # (a) primary=gemini (CR-017) + driver thật tên 'gemini' → chạy được.
    # Ghi cache trước ở chế độ thường...
    AIAdapter(
        drivers={"scripted": ScriptedDriver([OK_JSON])}
    ).complete(**base_kwargs())

    # ...bật DEMO_LIVE: cache có sẵn vẫn KHÔNG được đọc, driver bị gọi thật.
    monkeypatch.setenv("DEMO_LIVE", "1")
    monkeypatch.setenv("AI_PRIMARY", "gemini")
    driver = FakeLiveDriver(name="gemini", request_id="gem-req-42")
    adapter = AIAdapter(drivers={"gemini": driver})

    result1 = adapter.complete(**base_kwargs())
    result2 = adapter.complete(**base_kwargs())
    assert driver.calls == 2  # không đọc cache, cũng không ghi (call 2 vẫn chạm driver)
    for result in (result1, result2):
        assert result.meta["cached"] is False
        assert result.meta["provider"] == "gemini"     # audit bắt buộc
        assert result.meta["request_id"] == "gem-req-42"


def test_demo_live_with_scripted_driver_raises(adapter_env, monkeypatch):
    # (b) scripted cấm demo KỂ CẢ khi được inject dưới tên primary hiện hành
    monkeypatch.setenv("DEMO_LIVE", "1")
    monkeypatch.setenv("AI_PRIMARY", "gemini")
    adapter = AIAdapter(drivers={"gemini": ScriptedDriver([OK_JSON], name="gemini")})
    with pytest.raises(DemoLiveViolation):
        adapter.complete(**base_kwargs())


def test_demo_live_fpt_primary_still_runs(adapter_env, monkeypatch):
    # (c) FPT có key → đổi env AI_PRIMARY=fpt là demo-live chạy như cũ, không sửa code
    monkeypatch.setenv("DEMO_LIVE", "1")
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    driver = FakeLiveDriver(name="fpt", request_id="fpt-req-42")
    adapter = AIAdapter(drivers={"fpt": driver})

    result = adapter.complete(**base_kwargs())
    assert driver.calls == 1
    assert result.meta["cached"] is False
    assert result.meta["provider"] == "fpt"
    assert result.meta["request_id"] == "fpt-req-42"


def test_demo_live_locks_fallback(adapter_env, monkeypatch):
    # (d) PROVIDER_DOWN từ primary khi DEMO_LIVE=1 → fail-closed, KHÔNG failover
    import httpx

    monkeypatch.setenv("DEMO_LIVE", "1")
    monkeypatch.setenv("AI_PRIMARY", "gemini")
    down = ScriptedDriver([httpx.ConnectError("down")], name="gemini")
    # ScriptedDriver bị cấm demo → dùng FakeLiveDriver ném lỗi qua call mượn,
    # instance vẫn không phải Scripted
    driver = FakeLiveDriver(name="gemini")
    driver.call = down.call
    fallback = FakeLiveDriver(name="openrouter")
    adapter = AIAdapter(drivers={"gemini": driver, "openrouter": fallback})
    with pytest.raises(ProcessingFailure, match="fallback bị khoá"):
        adapter.complete(**base_kwargs())
    assert fallback.calls == 0  # fallback bị khoá, không silent switch
