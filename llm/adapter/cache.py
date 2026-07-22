# llm/adapter/cache.py — file-cache JSON dưới AI_CACHE_DIR (CR-011 D2: cache mặc
# định BẬT để tiết kiệm credit FPT; DEMO_LIVE=1 → không đọc không ghi).
# Key = sha256 của ĐỦ 7 thành phần (§4) — lệch bất kỳ thành phần nào là MISS,
# không bao giờ lấy "gần đúng".
from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from llm.config import Config

KEY_COMPONENTS = (
    "prompt_id",
    "prompt_version",
    "prompt_hash",
    "model",
    "params",
    "schema_version",
    "input_hash",
)


def cache_key(
    *,
    prompt_id: str,
    prompt_version: str,
    prompt_hash: str,
    model: str,
    params: dict | None,
    schema_version: str,
    input_hash: str,
) -> str:
    payload = {
        "prompt_id": prompt_id,
        "prompt_version": prompt_version,
        "prompt_hash": prompt_hash,
        "model": model,
        "params": params or {},
        "schema_version": schema_version,
        "input_hash": input_hash,
    }
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class FileCache:
    """Cache bật khi AI_CACHE=on; DEMO_LIVE=1 vô hiệu hoá hoàn toàn (bypass)."""

    def __init__(self, config: Config):
        self.enabled = config.ai_cache and not config.demo_live
        self._dir = Path(config.ai_cache_dir)

    def _path(self, key: str) -> Path:
        return self._dir / f"{key}.json"

    def get(self, key: str) -> dict[str, Any] | None:
        if not self.enabled:
            return None
        path = self._path(key)
        if not path.exists():
            return None
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None  # entry hỏng coi như miss — fail-closed về phía gọi thật

    def put(self, key: str, value: dict[str, Any]) -> None:
        if not self.enabled:
            return
        self._dir.mkdir(parents=True, exist_ok=True)
        self._path(key).write_text(
            json.dumps(value, ensure_ascii=False, sort_keys=True), encoding="utf-8"
        )
