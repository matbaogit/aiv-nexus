# DoD (f): PROVIDER_DOWN ở primary → failover theo AI_FALLBACK_ORDER,
# meta fallback=true + provider thật — không silent switch (UI cần badge).
from __future__ import annotations

import httpx
import pytest

from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import AIErrorClass, ProcessingFailure
from llm.tests.conftest import OK_JSON, base_kwargs


def test_provider_down_fails_over_in_order(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    fpt = ScriptedDriver([httpx.ConnectError("down")], name="fpt")
    openrouter = ScriptedDriver([OK_JSON], name="openrouter")
    gemini = ScriptedDriver([OK_JSON], name="gemini")
    adapter = AIAdapter(drivers={"fpt": fpt, "openrouter": openrouter, "gemini": gemini})

    result = adapter.complete(**base_kwargs())
    assert result.meta["fallback"] is True
    assert result.meta["provider"] == "openrouter"  # provider THẬT, không giả danh primary
    assert len(fpt.calls) == 1
    assert len(openrouter.calls) == 1
    assert len(gemini.calls) == 0  # đúng thứ tự AI_FALLBACK_ORDER, không nhảy cóc


def test_fallback_order_env_is_respected(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    monkeypatch.setenv("AI_FALLBACK_ORDER", "gemini,openrouter")
    fpt = ScriptedDriver([httpx.ConnectError("down")], name="fpt")
    openrouter = ScriptedDriver([OK_JSON], name="openrouter")
    gemini = ScriptedDriver([OK_JSON], name="gemini")
    adapter = AIAdapter(drivers={"fpt": fpt, "openrouter": openrouter, "gemini": gemini})

    result = adapter.complete(**base_kwargs())
    assert result.meta["provider"] == "gemini"
    assert len(openrouter.calls) == 0


def test_all_providers_down_fails_closed(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    drivers = {
        name: ScriptedDriver([httpx.ConnectError("down")], name=name)
        for name in ("fpt", "openrouter", "gemini")
    }
    adapter = AIAdapter(drivers=drivers)
    with pytest.raises(ProcessingFailure) as exc_info:
        adapter.complete(**base_kwargs())
    assert exc_info.value.error_class is AIErrorClass.PROVIDER_DOWN
    assert all(len(d.calls) == 1 for d in drivers.values())


def test_fallback_result_is_not_cached(adapter_env, monkeypatch):
    # Cache key mang model primary — lưu kết quả driver khác là "gần đúng", cấm (§4).
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter = AIAdapter(drivers={
        "fpt": ScriptedDriver([httpx.ConnectError("down")], name="fpt"),
        "openrouter": ScriptedDriver([OK_JSON], name="openrouter"),
    })
    assert adapter.complete(**base_kwargs()).meta["fallback"] is True

    cache_dir = adapter_env / "cache"
    assert not cache_dir.exists() or not list(cache_dir.glob("*.json"))
