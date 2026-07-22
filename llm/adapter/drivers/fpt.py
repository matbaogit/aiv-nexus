# llm/adapter/drivers/fpt.py — driver PRIMARY (CR-011 D2: DoD BTC "gọi thật trong
# demo"). FPT Serverless Inference là API OpenAI-compatible.
from __future__ import annotations

from llm.adapter.drivers.openai_compat import OpenAICompatDriver
from llm.config import Config


class FPTDriver(OpenAICompatDriver):
    name = "fpt"

    def __init__(self, config: Config):
        super().__init__(
            api_key=config.fpt_api_key,
            key_var="FPT_API_KEY",
            base_url=config.fpt_base_url,
            base_url_var="FPT_BASE_URL",
            model=config.fpt_model,
            model_var="FPT_MODEL",
            timeout=config.ai_timeout_seconds,
        )
