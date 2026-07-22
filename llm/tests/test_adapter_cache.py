# DoD (a): cache ghi/hit + lệch BẤT KỲ thành phần nào trong 7 = miss.
from __future__ import annotations

import pytest

from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.tests.conftest import OK_JSON, base_kwargs


def _adapter(responses):
    return AIAdapter(drivers={"scripted": ScriptedDriver(responses)}, sleep=lambda s: None)


def test_cache_write_then_hit_skips_driver(adapter_env):
    result1 = _adapter([OK_JSON]).complete(**base_kwargs())
    assert result1.meta["cached"] is False
    assert result1.output.count == 1

    # Driver rỗng: nếu bị gọi lần 2 sẽ nổ ScriptedExhausted → chứng minh hit.
    empty_driver = ScriptedDriver([])
    result2 = AIAdapter(drivers={"scripted": empty_driver}).complete(**base_kwargs())
    assert result2.meta["cached"] is True
    assert empty_driver.calls == []
    assert result2.output == result1.output
    assert result2.meta["provider"] == "scripted"


@pytest.mark.parametrize(
    "override",
    [
        {"prompt_id": "p.other"},
        {"prompt_version": "2"},
        {"prompt_hash": "ph-xyz"},
        {"model": "m-other"},
        {"params": {"temperature": 1}},
        {"schema_version": "2"},
        {"user": "USER INPUT KHÁC"},  # đổi input → input_hash đổi
    ],
    ids=["prompt_id", "prompt_version", "prompt_hash", "model", "params",
         "schema_version", "input_hash"],
)
def test_any_key_component_change_is_miss(adapter_env, override):
    _adapter([OK_JSON]).complete(**base_kwargs())

    driver = ScriptedDriver([OK_JSON])
    result = AIAdapter(drivers={"scripted": driver}).complete(**base_kwargs(**override))
    assert result.meta["cached"] is False  # miss — không lấy "gần đúng"
    assert len(driver.calls) == 1


def test_cache_off_always_calls_driver(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_CACHE", "off")
    _adapter([OK_JSON]).complete(**base_kwargs())

    driver = ScriptedDriver([OK_JSON])
    result = AIAdapter(drivers={"scripted": driver}).complete(**base_kwargs())
    assert result.meta["cached"] is False
    assert len(driver.calls) == 1
