# llm/adapter/drivers/openrouter.py — fallback 1 theo AI_FALLBACK_ORDER.
from __future__ import annotations

from llm.adapter.drivers.openai_compat import OpenAICompatDriver
from llm.config import Config


class OpenRouterDriver(OpenAICompatDriver):
    name = "openrouter"

    def __init__(self, config: Config):
        super().__init__(
            api_key=config.openrouter_api_key,
            key_var="OPENROUTER_API_KEY",
            base_url=config.openrouter_base_url,
            base_url_var="OPENROUTER_BASE_URL",
            model=config.openrouter_model,
            model_var="OPENROUTER_MODEL",
            timeout=config.ai_timeout_seconds,
        )
