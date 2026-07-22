# DoD (e): scripted hết list → lỗi "exhausted"; response đi qua ĐÚNG đường
# parse/validate như driver thật. (scripted + DEMO_LIVE=1 → test_adapter_demo_live.)
from __future__ import annotations

import pytest

from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import ProcessingFailure, ScriptedExhausted
from llm.tests.conftest import OK_JSON, base_kwargs


def test_exhausted_raises_directly():
    driver = ScriptedDriver([OK_JSON])
    driver.call(system="s", user="u")
    with pytest.raises(ScriptedExhausted, match="exhausted"):
        driver.call(system="s", user="u")


def test_exhausted_surfaces_through_adapter(adapter_env):
    adapter = AIAdapter(drivers={"scripted": ScriptedDriver([])})
    with pytest.raises(ProcessingFailure, match="exhausted"):
        adapter.complete(**base_kwargs())


def test_scripted_goes_through_real_parse_validate_path(adapter_env):
    # Response kịch bản sai schema vẫn bị validate bắt như driver thật —
    # không có "đường tắt cho test".
    adapter = AIAdapter(
        drivers={"scripted": ScriptedDriver(['{"message": "hi"}', '{"message": "hi"}'])}
    )
    with pytest.raises(ProcessingFailure):
        adapter.complete(**base_kwargs())


def test_scripted_records_calls_for_assertions():
    driver = ScriptedDriver([OK_JSON])
    driver.call(system="SYS", user="USR")
    assert driver.calls == [{"system": "SYS", "user": "USR"}]
