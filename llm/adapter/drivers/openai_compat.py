# llm/adapter/drivers/openai_compat.py — phần chung cho FPT + OpenRouter
# (cả hai đều là API dạng OpenAI chat/completions). KHÔNG phải driver độc lập.
from __future__ import annotations

import httpx

from llm.adapter.drivers import RawResponse
from llm.adapter.errors import MissingCredentials

# Header có thể chứa request id, ưu tiên theo thứ tự (dispatch: header trước body).
_REQUEST_ID_HEADERS = ("x-request-id", "x-requestid", "request-id")


def extract_request_id(headers: httpx.Headers, body: dict) -> str | None:
    for name in _REQUEST_ID_HEADERS:
        if headers.get(name):
            return headers.get(name)
    value = body.get("id")
    return str(value) if value else None


class OpenAICompatDriver:
    """Driver OpenAI-compatible. Thiếu config → MissingCredentials lúc GỌI,
    message chỉ nêu TÊN biến env (không nêu giá trị); import luôn sạch."""

    name = "openai-compat"

    def __init__(
        self,
        *,
        api_key: str,
        key_var: str,
        base_url: str,
        base_url_var: str,
        model: str,
        model_var: str,
        timeout: float,
    ):
        self._api_key = api_key
        self._key_var = key_var
        self._base_url = base_url.rstrip("/")
        self._base_url_var = base_url_var
        self.model = model
        self._model_var = model_var
        self._timeout = timeout

    def _require_config(self) -> None:
        missing = [
            var
            for var, value in (
                (self._key_var, self._api_key),
                (self._base_url_var, self._base_url),
                (self._model_var, self.model),
            )
            if not value or value.startswith("DIEN_KEY_THAT")
        ]
        if missing:
            raise MissingCredentials(
                f"driver {self.name} thiếu biến env: {', '.join(missing)} — điền vào .env"
            )

    def call(self, system: str, user: str) -> RawResponse:
        self._require_config()
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        headers = {"Authorization": f"Bearer {self._api_key}"}
        with httpx.Client(timeout=self._timeout) as client:
            response = client.post(
                f"{self._base_url}/chat/completions", headers=headers, json=payload
            )
        response.raise_for_status()
        body = response.json()
        text = body["choices"][0]["message"]["content"]
        return RawResponse(
            text=text,
            provider=self.name,
            request_id=extract_request_id(response.headers, body),
        )
