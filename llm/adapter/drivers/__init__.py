# llm/adapter/drivers/ — 4 driver: fpt (PRIMARY) / openrouter / gemini / scripted.
# Driver chỉ: build request → gọi (httpx) → parse text + request_id → NÉM LỖI THÔ.
# Phân loại lỗi là việc của errors.classify(); retry/failover là việc của base.py.
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class RawResponse:
    """Kết quả thô một lần chạm model — chưa parse JSON, chưa validate schema."""

    text: str                      # nội dung model trả (kỳ vọng là JSON string)
    provider: str                  # tên driver thật đã trả lời (cho meta/badge UI)
    request_id: str | None = None  # ưu tiên header, fallback body — cho audit DEMO_LIVE
