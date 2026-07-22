# DISP-24 — attribution: `actor` (backend truyền req.author) vào calls.jsonl, NHƯNG
# KHÔNG vào cache key → cache vẫn chung cross-actor (tiết kiệm credit). Test 100% offline.
from __future__ import annotations

import json

from llm.adapter import complete_structured
from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.schemas.extraction import ExtractionResult
from llm.tests.conftest import OK_JSON, base_kwargs

MINIMAL_OUTPUT = (
    '{"summary": "Không có gì mới.", "completed_items": [], "tasks": [],'
    ' "blockers": [], "decisions": [], "missing_information": []}'
)


def _log_lines(adapter_env):
    return (adapter_env / "logs" / "calls.jsonl").read_text(encoding="utf-8").strip().splitlines()


def test_log_records_actor(adapter_env):
    AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(
        actor="alice", **base_kwargs())
    record = json.loads(_log_lines(adapter_env)[-1])
    assert record["actor"] == "alice"


def test_actor_defaults_none_when_not_passed(adapter_env):
    # back-compat: caller cũ không truyền actor → field có mặt, giá trị null (không vỡ log cũ)
    AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(**base_kwargs())
    record = json.loads(_log_lines(adapter_env)[-1])
    assert record["actor"] is None


def test_actor_not_in_cache_key_shared_hit(adapter_env):
    # call 1: actor alice → ghi cache
    r1 = AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(
        actor="alice", **base_kwargs())
    assert r1.meta["cached"] is False

    # call 2: actor bob, CÙNG input, driver RỖNG — nếu actor lọt vào key thì miss →
    # ScriptedExhausted. HIT chứng minh actor không nằm trong 7 thành phần cache key.
    r2 = AIAdapter(drivers={"scripted": ScriptedDriver([])}).complete(
        actor="bob", **base_kwargs())
    assert r2.meta["cached"] is True  # cache CHUNG cross-actor

    lines = _log_lines(adapter_env)
    assert len(lines) == 2
    first, second = json.loads(lines[0]), json.loads(lines[1])
    # attribution vẫn per-call kể cả trên cache hit (biết AI được gọi nhân danh AI nào)
    assert first["actor"] == "alice" and first["cached"] is False
    assert second["actor"] == "bob" and second["cached"] is True


def test_facade_threads_actor_to_log(adapter_env, monkeypatch):
    # plumbing facade → complete → _write_log: complete_structured(actor=...) phải xuống log
    monkeypatch.setenv("AI_PRIMARY", "fpt")
    adapter = AIAdapter(drivers={"fpt": ScriptedDriver([MINIMAL_OUTPUT], name="fpt")})
    complete_structured(
        prompt_id="extract_update",
        input_text="Community đã hoàn thành nội dung form đăng ký workshop.",
        schema=ExtractionResult,
        author="Vy",
        adapter=adapter,
        actor="duydong",
    )
    record = json.loads(_log_lines(adapter_env)[-1])
    assert record["actor"] == "duydong"  # actor (người gọi) khác author (metadata nguồn)
