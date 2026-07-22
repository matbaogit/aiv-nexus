# DISP-04 — facade complete_structured: đúng đường import + tuple contract mà
# backend/app/llm_client.py gọi; render qua loader thật; KHÔNG nuốt lỗi.
from __future__ import annotations

import pytest

# (c) ĐÚNG đường import của backend — import fail là gãy llm_client
from llm.adapter import complete_structured
from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import DemoLiveViolation, ProcessingFailure
from llm.schemas.extraction import ExtractionResult

MINIMAL_OUTPUT = (
    '{"summary": "Không có gì mới.", "completed_items": [], "tasks": [],'
    ' "blockers": [], "decisions": [], "missing_information": []}'
)


def _fpt_scripted(responses):
    driver = ScriptedDriver(responses, name="fpt")
    return AIAdapter(drivers={"fpt": driver}), driver


def test_returns_backend_tuple_and_renders_real_prompt(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter, driver = _fpt_scripted([MINIMAL_OUTPUT])

    result, provider, request_id = complete_structured(
        prompt_id="extract_update",
        input_text="Community đã hoàn thành nội dung form đăng ký workshop.",
        schema=ExtractionResult,
        author="Vy",
        team="Community",
        source_id="SRC-100",
        created_at="2026-07-17T10:00:00+07:00",
        adapter=adapter,
    )

    assert isinstance(result, ExtractionResult)
    assert provider == "fpt"
    assert request_id is not None

    call = driver.calls[0]  # render đi qua loader thật, không bypass
    assert "# RULES" in call["system"]
    assert "{{output_schema}}" not in call["system"]
    assert 'id="SRC-100"' in call["user"]
    assert 'author="Vy"' in call["user"]
    assert "Community đã hoàn thành" in call["user"]
    assert "{{" not in call["user"]


def test_missing_metadata_becomes_empty_strings_not_invented(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter, driver = _fpt_scripted([MINIMAL_OUTPUT])

    complete_structured(
        prompt_id="extract_update",
        input_text="Cập nhật ngắn.",
        schema=ExtractionResult,
        adapter=adapter,
    )

    user = driver.calls[0]["user"]
    assert 'id="" type="status_update" author="" team="" created_at=""' in user


def test_processing_failure_not_swallowed(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter, _ = _fpt_scripted(["not json", "still not json"])
    with pytest.raises(ProcessingFailure):
        complete_structured(
            prompt_id="extract_update",
            input_text="x",
            schema=ExtractionResult,
            adapter=adapter,
        )


def test_demo_live_violation_not_swallowed(adapter_env, monkeypatch):
    monkeypatch.setenv("DEMO_LIVE", "1")
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter, _ = _fpt_scripted([MINIMAL_OUTPUT])  # scripted đóng vai fpt → cấm demo
    with pytest.raises(DemoLiveViolation):
        complete_structured(
            prompt_id="extract_update",
            input_text="x",
            schema=ExtractionResult,
            adapter=adapter,
        )
