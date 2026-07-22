# DoD (g): sau 1 call, log JSON-lines tồn tại, đủ field trace, và KHÔNG chứa
# giá trị *_API_KEY (luật redaction — implement-trace-observability).
from __future__ import annotations

import json

from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.tests.conftest import OK_JSON, base_kwargs

FAKE_KEYS = {
    "FPT_API_KEY": "FAKE-FPT-KEY-9f8e7d-DO-NOT-LOG",
    "OPENROUTER_API_KEY": "FAKE-OR-KEY-1a2b3c-DO-NOT-LOG",
    "GEMINI_API_KEY": "FAKE-GM-KEY-4d5e6f-DO-NOT-LOG",
}

REQUIRED_FIELDS = (
    "ts", "prompt_id", "model", "provider", "request_id", "latency_ms",
    "input_hash", "output_id", "cached", "fallback",
)


def test_log_written_with_trace_fields_and_no_key_values(adapter_env, monkeypatch):
    for var, value in FAKE_KEYS.items():
        monkeypatch.setenv(var, value)

    result = AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(**base_kwargs())

    log_file = adapter_env / "logs" / "calls.jsonl"
    assert log_file.exists()
    content = log_file.read_text(encoding="utf-8")
    for value in FAKE_KEYS.values():
        assert value not in content  # redaction: không bao giờ log giá trị key
    assert "USER INPUT" not in content  # text nguồn cũng không bao giờ vào log

    record = json.loads(content.strip().splitlines()[-1])
    for field in REQUIRED_FIELDS:
        assert field in record, f"log thiếu field {field}"
    assert record["prompt_id"] == "p.extract"
    assert record["provider"] == "scripted"
    # DISP-18: request_id trong log khớp meta trả về — join được với audit backend
    assert record["request_id"] == result.meta["request_id"] and record["request_id"]
    assert record["cached"] is False


def test_cache_hit_is_also_logged(adapter_env):
    AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(**base_kwargs())
    AIAdapter(drivers={"scripted": ScriptedDriver([])}).complete(**base_kwargs())

    lines = (adapter_env / "logs" / "calls.jsonl").read_text(encoding="utf-8").strip().splitlines()
    assert len(lines) == 2
    first, second = json.loads(lines[0]), json.loads(lines[1])
    assert first["cached"] is False
    assert second["cached"] is True
    # Cache-hit giữ request_id của call GỐC — chấp nhận theo DISP-18, cached=true nói rõ
    assert second["request_id"] == first["request_id"]
