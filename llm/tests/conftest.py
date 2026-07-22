# llm/tests/conftest.py — fixture cho test adapter DISP-01 (100% scripted/mock,
# KHÔNG chạm mạng). Fixture prefix `adapter_` để không đụng fixture DISP-02.
from __future__ import annotations

import httpx
import pytest
from pydantic import BaseModel

from llm.adapter.drivers import RawResponse
from llm.config import ENV_VARS

OK_JSON = '{"message": "hi", "count": 1}'
BAD_SCHEMA_JSON = '{"message": "hi", "count": "notanint"}'
BAD_PARSE = '{"message": "hi", '


class Greeting(BaseModel):
    message: str
    count: int


class FakeLiveDriver:
    """Mock driver 'thật' (không phải ScriptedDriver) — cho test DEMO_LIVE hợp lệ."""

    def __init__(self, name: str = "fpt", text: str = OK_JSON, request_id: str = "req-live-1"):
        self.name = name
        self.model = "fake-live-model"
        self._text = text
        self._request_id = request_id
        self.calls = 0

    def call(self, system: str, user: str) -> RawResponse:
        self.calls += 1
        return RawResponse(text=self._text, provider=self.name, request_id=self._request_id)


def http_status_error(code: int) -> httpx.HTTPStatusError:
    request = httpx.Request("POST", "https://unit.test/chat/completions")
    response = httpx.Response(code, request=request)
    return httpx.HTTPStatusError(f"status {code}", request=request, response=response)


def base_kwargs(**overrides):
    """Kwargs chuẩn cho complete() — mỗi test override đúng phần mình cần."""
    kwargs = dict(
        prompt_id="p.extract",
        prompt_version="1",
        prompt_hash="ph-abc",
        system="SYSTEM PROMPT",
        user="USER INPUT",
        schema=Greeting,
        schema_version="1",
        params={"temperature": 0},
        model="m-test",
        scope="EXTRACTION",
    )
    kwargs.update(overrides)
    return kwargs


@pytest.fixture
def adapter_env(monkeypatch, tmp_path):
    """Env sạch + cache/log trỏ vào tmp — mỗi test một thế giới riêng."""
    for var in ENV_VARS:
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("AI_PRIMARY", "scripted")
    monkeypatch.setenv("AI_CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setenv("AI_LOG_DIR", str(tmp_path / "logs"))
    return tmp_path
