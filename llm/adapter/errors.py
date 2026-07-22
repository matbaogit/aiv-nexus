# llm/adapter/errors.py — phân loại lỗi TRA BẢNG (RESEARCH-AI-ARCHITECTURE §2 bất biến 2).
# Driver chỉ ném lỗi thô; quyết định retry/failover/fail nằm ở base.py.
from __future__ import annotations

import json
from enum import Enum

import httpx
from pydantic import ValidationError


class AIErrorClass(Enum):
    PARSE_INVALID = "PARSE_INVALID"    # JSON vỡ hẳn → resample 1 lần, không feedback
    SCHEMA_INVALID = "SCHEMA_INVALID"  # JSON hợp lệ nhưng sai schema → repair 1 lần có envelope
    RETRYABLE = "RETRYABLE"            # timeout/429/5xx → backoff+jitter, 1 lần
    PROVIDER_DOWN = "PROVIDER_DOWN"    # connect error → failover theo AI_FALLBACK_ORDER
    FATAL = "FATAL"                    # auth/4xx khác/không nhận diện → 0 retry, fail thẳng


class MissingCredentials(Exception):
    """Thiếu biến env lúc GỌI driver. Message chỉ nêu TÊN biến, không nêu giá trị."""


class ScriptedExhausted(Exception):
    """Scripted driver hết kịch bản — test thiếu response, là bug của test."""


class DemoLiveViolation(Exception):
    """DEMO_LIVE=1 nhưng driver active không phải fpt (hoặc là scripted)."""


class ProcessingFailure(Exception):
    """Mọi nhánh cạn đổ về đây — fail-closed, không partial, không tự vá output."""

    def __init__(self, scope: str, detail: str, error_class: AIErrorClass | None = None):
        self.scope = scope
        self.detail = detail
        self.error_class = error_class
        suffix = f" [{error_class.value}]" if error_class else ""
        super().__init__(f"ProcessingFailure(scope={scope}){suffix}: {detail}")


def _classify_status(code: int) -> AIErrorClass:
    if code == 429 or code >= 500:
        return AIErrorClass.RETRYABLE
    return AIErrorClass.FATAL  # 401/403 và mọi 4xx khác


# Bảng tra THEO THỨ TỰ — subclass đặc thù đứng trước lớp cha (TimeoutException
# và ConnectError đều là con của TransportError).
_EXCEPTION_TABLE: tuple[tuple[type[BaseException], AIErrorClass], ...] = (
    (json.JSONDecodeError, AIErrorClass.PARSE_INVALID),
    (ValidationError, AIErrorClass.SCHEMA_INVALID),
    (httpx.TimeoutException, AIErrorClass.RETRYABLE),
    (httpx.ConnectError, AIErrorClass.PROVIDER_DOWN),
    (httpx.TransportError, AIErrorClass.PROVIDER_DOWN),
    (MissingCredentials, AIErrorClass.FATAL),
)


def classify(exc: BaseException) -> AIErrorClass:
    """MỘT hàm phân loại duy nhất cho toàn adapter — cấm if-else rải rác ở driver."""
    if isinstance(exc, httpx.HTTPStatusError):
        return _classify_status(exc.response.status_code)
    for exc_type, error_class in _EXCEPTION_TABLE:
        if isinstance(exc, exc_type):
            return error_class
    return AIErrorClass.FATAL  # không nhận diện được → fail-closed
