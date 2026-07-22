# llm/config.py — đọc env ĐÚNG TÊN theo .env.example (DISP-01).
# Không validate key lúc import: thiếu key chỉ FATAL lúc GỌI driver (drivers/*).
from __future__ import annotations

import os
from dataclasses import dataclass, field

# Default khớp .env.example — đổi default phải đổi cả hai nơi.
_DEFAULTS = {
    "AI_PRIMARY": "fpt",
    "FPT_API_KEY": "",
    "FPT_BASE_URL": "",
    "FPT_MODEL": "",
    "OPENROUTER_API_KEY": "",
    "OPENROUTER_BASE_URL": "https://openrouter.ai/api/v1",
    "OPENROUTER_MODEL": "",
    "GEMINI_API_KEY": "",
    "GEMINI_MODEL": "",
    "AI_TIMEOUT_SECONDS": "60",
    "AI_CACHE": "on",
    "AI_CACHE_DIR": "llm/cache",
    "DEMO_LIVE": "0",
    "AI_FALLBACK_ORDER": "openrouter,gemini",
    "AI_LOG_DIR": "llm/logs",
    "EMBEDDING_MODEL": "gemini-embedding-2",
    "EMBEDDING_DIM": "3072",
    "EMBEDDING_LINK_THRESHOLD": "0.75",
}

ENV_VARS = tuple(_DEFAULTS)


def _get(name: str) -> str:
    value = os.environ.get(name, "")
    return value if value.strip() else _DEFAULTS[name]


@dataclass(frozen=True)
class Config:
    ai_primary: str
    fpt_api_key: str
    fpt_base_url: str
    fpt_model: str
    openrouter_api_key: str
    openrouter_base_url: str
    openrouter_model: str
    gemini_api_key: str
    gemini_model: str
    ai_timeout_seconds: float
    ai_cache: bool
    ai_cache_dir: str
    demo_live: bool
    ai_fallback_order: tuple[str, ...] = field(default=("openrouter", "gemini"))
    ai_log_dir: str = "llm/logs"
    embedding_model: str = "gemini-embedding-2"
    embedding_dim: int = 3072
    embedding_link_threshold: float = 0.75


def load_config() -> Config:
    """Đọc env tại thời điểm gọi (không đọc lúc import — test monkeypatch được)."""
    return Config(
        ai_primary=_get("AI_PRIMARY").strip().lower(),
        fpt_api_key=_get("FPT_API_KEY"),
        fpt_base_url=_get("FPT_BASE_URL"),
        fpt_model=_get("FPT_MODEL"),
        openrouter_api_key=_get("OPENROUTER_API_KEY"),
        openrouter_base_url=_get("OPENROUTER_BASE_URL"),
        openrouter_model=_get("OPENROUTER_MODEL"),
        gemini_api_key=_get("GEMINI_API_KEY"),
        gemini_model=_get("GEMINI_MODEL"),
        ai_timeout_seconds=float(_get("AI_TIMEOUT_SECONDS")),
        ai_cache=_get("AI_CACHE").strip().lower() == "on",
        ai_cache_dir=_get("AI_CACHE_DIR"),
        demo_live=_get("DEMO_LIVE").strip() == "1",
        ai_fallback_order=tuple(
            p.strip().lower() for p in _get("AI_FALLBACK_ORDER").split(",") if p.strip()
        ),
        ai_log_dir=_get("AI_LOG_DIR"),
        embedding_model=_get("EMBEDDING_MODEL").strip(),
        embedding_dim=int(_get("EMBEDDING_DIM")),
        embedding_link_threshold=float(_get("EMBEDDING_LINK_THRESHOLD")),
    )
