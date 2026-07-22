# llm/adapter/drivers/gemini.py — fallback 2, gọi Gemini API trực tiếp
# (generateContent). Endpoint là HẰNG SỐ: .env.example không có biến base-url
# riêng cho Gemini, mà cấm tự chế tên biến mới.
from __future__ import annotations

import httpx

from llm.adapter.drivers import RawResponse
from llm.adapter.errors import MissingCredentials
from llm.config import Config

_GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta"
_REQUEST_ID_HEADERS = ("x-goog-request-id", "x-request-id")


class GeminiDriver:
    name = "gemini"

    def __init__(self, config: Config):
        self._api_key = config.gemini_api_key
        self.model = config.gemini_model
        self._timeout = config.ai_timeout_seconds

    def _require_config(self) -> None:
        missing = [
            var
            for var, value in (("GEMINI_API_KEY", self._api_key), ("GEMINI_MODEL", self.model))
            if not value or value.startswith("DIEN_KEY_THAT")
        ]
        if missing:
            raise MissingCredentials(
                f"driver gemini thiếu biến env: {', '.join(missing)} — điền vào .env"
            )

    def call(self, system: str, user: str) -> RawResponse:
        self._require_config()
        payload = {
            "system_instruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            # JSON mode bắt buộc: không có thì gemini-2.5-flash bọc ```json fence,
            # base.py json.loads vỡ ngay char 0 (PARSE_INVALID) — phát hiện khi deploy 18/07.
            "generationConfig": {"responseMimeType": "application/json"},
        }
        headers = {"x-goog-api-key": self._api_key}
        url = f"{_GEMINI_ENDPOINT}/models/{self.model}:generateContent"
        with httpx.Client(timeout=self._timeout) as client:
            response = client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        body = response.json()
        text = body["candidates"][0]["content"]["parts"][0]["text"]
        request_id = next(
            (response.headers.get(h) for h in _REQUEST_ID_HEADERS if response.headers.get(h)),
            None,
        ) or body.get("responseId")
        return RawResponse(text=text, provider=self.name, request_id=request_id)
