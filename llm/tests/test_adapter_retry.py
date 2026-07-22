# DoD (c): retry THEO LOẠI — JSON vỡ → đúng 1 resample không feedback; pydantic
# fail → đúng 1 repair kèm envelope đủ 5 field; RETRYABLE → backoff 1 lần;
# FATAL → 0 retry. Mọi nhánh cạn → ProcessingFailure, không partial.
from __future__ import annotations

import httpx
import pytest

from llm.adapter.base import AIAdapter, REPAIR_INSTRUCTION
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import AIErrorClass, ProcessingFailure
from llm.tests.conftest import (
    BAD_PARSE,
    BAD_SCHEMA_JSON,
    OK_JSON,
    base_kwargs,
    http_status_error,
)


def _adapter(responses, sleeps=None):
    driver = ScriptedDriver(responses)
    recorder = sleeps.append if sleeps is not None else (lambda s: None)
    return AIAdapter(drivers={"scripted": driver}, sleep=recorder), driver


def test_parse_invalid_resamples_once_without_feedback(adapter_env):
    adapter, driver = _adapter([BAD_PARSE, OK_JSON])
    result = adapter.complete(**base_kwargs())
    assert result.output.count == 1
    assert len(driver.calls) == 2
    # Resample thuần: message y hệt lần đầu, KHÔNG đính feedback
    assert driver.calls[1]["user"] == driver.calls[0]["user"] == "USER INPUT"


def test_parse_invalid_twice_fails_closed(adapter_env):
    adapter, driver = _adapter([BAD_PARSE, BAD_PARSE])
    with pytest.raises(ProcessingFailure) as exc_info:
        adapter.complete(**base_kwargs())
    assert exc_info.value.error_class is AIErrorClass.PARSE_INVALID
    assert exc_info.value.scope == "EXTRACTION"
    assert len(driver.calls) == 2  # đúng 1 resample, không hơn


def test_schema_invalid_repairs_once_with_full_envelope(adapter_env):
    adapter, driver = _adapter([BAD_SCHEMA_JSON, OK_JSON])
    result = adapter.complete(**base_kwargs())
    assert result.output.count == 1
    assert len(driver.calls) == 2

    repair_message = driver.calls[1]["user"]
    # Envelope đủ 5 field theo Repair Feedback Contract (§2.1 / classify-retry-recovery)
    for field in ('"path"', '"rule"', '"got"', '"expected"', '"hint"'):
        assert field in repair_message
    assert '"verdict": "REJECTED"' in repair_message
    assert BAD_SCHEMA_JSON in repair_message        # output cũ gửi kèm
    assert REPAIR_INSTRUCTION in repair_message     # "Fix ONLY the listed violations..."
    assert '"count"' in repair_message              # path trỏ đúng field lỗi


def test_schema_invalid_twice_fails_closed(adapter_env):
    adapter, driver = _adapter([BAD_SCHEMA_JSON, BAD_SCHEMA_JSON])
    with pytest.raises(ProcessingFailure) as exc_info:
        adapter.complete(**base_kwargs())
    assert exc_info.value.error_class is AIErrorClass.SCHEMA_INVALID
    assert len(driver.calls) == 2  # đúng 1 repair — không "thử thêm lần nữa xem sao"


def test_retryable_backs_off_once(adapter_env):
    sleeps = []
    adapter, driver = _adapter([httpx.TimeoutException("slow"), OK_JSON], sleeps=sleeps)
    result = adapter.complete(**base_kwargs())
    assert result.output.count == 1
    assert len(driver.calls) == 2
    assert len(sleeps) == 1 and sleeps[0] > 0  # backoff + jitter


def test_retryable_twice_fails_closed(adapter_env):
    sleeps = []
    adapter, driver = _adapter(
        [httpx.TimeoutException("slow"), httpx.TimeoutException("slow")], sleeps=sleeps
    )
    with pytest.raises(ProcessingFailure) as exc_info:
        adapter.complete(**base_kwargs())
    assert exc_info.value.error_class is AIErrorClass.RETRYABLE
    assert len(driver.calls) == 2
    assert len(sleeps) == 1


def test_fatal_zero_retry(adapter_env):
    sleeps = []
    adapter, driver = _adapter([http_status_error(401), OK_JSON], sleeps=sleeps)
    with pytest.raises(ProcessingFailure) as exc_info:
        adapter.complete(**base_kwargs())
    assert exc_info.value.error_class is AIErrorClass.FATAL
    assert len(driver.calls) == 1  # 0 retry, fail thẳng
    assert sleeps == []
