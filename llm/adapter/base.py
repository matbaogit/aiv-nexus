# llm/adapter/base.py — MỘT luồng gọi model có kiểm soát (RESEARCH-AI-ARCHITECTURE §2):
# tối đa 3 chạm / 1 complete(), retry THEO LOẠI lỗi (mỗi lần chạm phải trả lời được
# "model biết thêm gì so với lần trước"), fail-closed mọi ngã — không partial,
# không tự vá output. Quyết định retry/failover nằm HẾT ở đây; driver chỉ ném lỗi thô.
from __future__ import annotations

import hashlib
import json
import random
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

from pydantic import ValidationError

from llm.adapter.budget import CallBudget
from llm.adapter.cache import FileCache, cache_key
from llm.adapter.drivers.fpt import FPTDriver
from llm.adapter.drivers.gemini import GeminiDriver
from llm.adapter.drivers.openrouter import OpenRouterDriver
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.errors import (
    AIErrorClass,
    DemoLiveViolation,
    ProcessingFailure,
    classify,
)
from llm.config import Config, load_config

# Trường hợp xấu nhất: call → resample(parse) → repair(schema) = 3 chạm (§2).
MAX_TOUCHES_PER_CALL = 3

_DRIVER_FACTORIES = {
    "fpt": FPTDriver,
    "openrouter": OpenRouterDriver,
    "gemini": GeminiDriver,
}

REPAIR_INSTRUCTION = (
    "Fix ONLY the listed violations. Keep every other field byte-identical. "
    "Return the full corrected JSON."
)


@dataclass
class AIResult:
    output: Any            # pydantic object (nếu có schema) hoặc dict đã parse
    meta: dict = field(default_factory=dict)
    # meta LUÔN có: provider, request_id, model, cached, fallback, latency_ms
    # (DEMO_LIVE=1: tầng API của Đức đọc provider/request_id từ đây để ghi audit —
    # adapter CHỈ surface meta, không tự ghi vào backend/.)


def envelope_from_validation_error(exc: ValidationError) -> dict:
    """Map pydantic e.errors() → Repair Feedback Contract (§2.1): envelope
    {verdict, violations[{path, rule, got, expected, hint}]} — đủ 5 field."""
    violations = []
    for err in exc.errors():
        path = ".".join(str(part) for part in err.get("loc", ())) or "$"
        violations.append(
            {
                "path": path,
                "rule": err.get("type", "unknown"),
                "got": repr(err.get("input")),
                "expected": err.get("msg", ""),
                "hint": f"Change the value at '{path}' so that: {err.get('msg', '')}.",
            }
        )
    return {"verdict": "REJECTED", "violations": violations}


def build_repair_message(original_user: str, prior_output: str, envelope: dict) -> str:
    """Repair có feedback: output cũ + bản kê vi phạm có địa chỉ + chỉ dẫn giữ
    nguyên phần đúng — để lần chạm thứ hai là SỬA ĐÚNG CHỖ, không đoán lại."""
    return (
        f"{original_user}\n\n"
        "Your previous output was REJECTED by the validator.\n"
        f"Previous output:\n{prior_output}\n\n"
        f"Violation report:\n{json.dumps(envelope, ensure_ascii=False, indent=2)}\n\n"
        f"{REPAIR_INSTRUCTION}"
    )


class AIAdapter:
    """Interface duy nhất cho backend: complete(...) -> AIResult.

    `drivers`: inject dict {name: driver} trong test (scripted); production để
    None — tự build từ config. `sleep`: inject để test backoff không phải chờ.
    """

    def __init__(
        self,
        config: Config | None = None,
        drivers: dict[str, Any] | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ):
        self.config = config or load_config()
        self._drivers: dict[str, Any] = dict(drivers or {})
        self._sleep = sleep

    # ---------- driver registry ----------

    def _get_driver(self, name: str) -> Any:
        if name not in self._drivers:
            factory = _DRIVER_FACTORIES.get(name)
            if factory is None:
                raise ValueError(
                    f"không có driver '{name}' — AI_PRIMARY/AI_FALLBACK_ORDER sai, "
                    "hoặc driver scripted chưa được inject (scripted cấm production)"
                )
            self._drivers[name] = factory(self.config)
        return self._drivers[name]

    # ---------- luồng chính ----------

    def complete(
        self,
        *,
        prompt_id: str,
        prompt_version: str,
        prompt_hash: str,
        system: str,
        user: str,
        schema: type | None = None,
        schema_version: str = "0",
        params: dict | None = None,
        model: str | None = None,
        input_hash: str | None = None,
        scope: str = "UNSPECIFIED",
        budget: CallBudget | None = None,
        actor: str | None = None,
    ) -> AIResult:
        cfg = self.config
        chain = [cfg.ai_primary] + [p for p in cfg.ai_fallback_order if p != cfg.ai_primary]
        driver = self._get_driver(chain[0])

        # CR-017: demo-live khóa theo AI_PRIMARY; FPT có key → đổi env AI_PRIMARY=fpt,
        # không sửa code. Driver active phải đúng là driver của primary; scripted vẫn
        # cấm demo tuyệt đối, kể cả khi được inject dưới tên primary.
        if cfg.demo_live:
            active = getattr(driver, "name", None)
            if isinstance(driver, ScriptedDriver) or active != cfg.ai_primary:
                raise DemoLiveViolation(
                    f"DEMO_LIVE=1 yêu cầu driver thật của primary '{cfg.ai_primary}', "
                    f"đang trỏ '{active}' ({type(driver).__name__}) — "
                    "sửa config, adapter không tự đổi"
                )
            chain = chain[:1]  # fallback bị khoá

        model = model or getattr(driver, "model", None) or "unknown"
        input_hash = input_hash or hashlib.sha256(user.encode("utf-8")).hexdigest()
        # DISP-24: `actor` CHỦ Ý không nằm trong cache_key — cache là nội dung-địa-chỉ
        # (prompt/model/input), chung cho mọi người gọi cùng input → vẫn tiết kiệm credit.
        # actor chỉ đi vào log attribution (_write_log), không đổi 7 thành phần key.
        key = cache_key(
            prompt_id=prompt_id,
            prompt_version=prompt_version,
            prompt_hash=prompt_hash,
            model=model,
            params=params,
            schema_version=schema_version,
            input_hash=input_hash,
        )

        cache = FileCache(cfg)  # DEMO_LIVE=1 → cache tự vô hiệu (không đọc không ghi)
        hit = cache.get(key)
        if hit is not None:
            output = self._validate(hit["output"], schema, scope, repairable=False)
            meta = {
                **hit.get("meta", {}),
                "cached": True,
                "fallback": False,
                "latency_ms": 0,
            }
            self._write_log(cfg, prompt_id=prompt_id, model=model, meta=meta,
                            input_hash=input_hash, parsed=hit["output"], actor=actor)
            return AIResult(output=output, meta=meta)

        # Mỗi loại retry đúng 1 lần cho toàn complete() — tổng chạm ≤ 3.
        used = {"resample": False, "repair": False, "backoff": False}
        touches = 0
        chain_index = 0
        fallback_used = False
        current_user = user

        while True:
            if touches >= MAX_TOUCHES_PER_CALL:
                raise ProcessingFailure(
                    scope, f"bounded call cạn: đã chạm {touches}/{MAX_TOUCHES_PER_CALL} lần"
                )
            if budget is not None:
                budget.spend()  # BudgetExceeded = bug, nổ thẳng, không bọc
            touches += 1

            started = time.perf_counter()
            try:
                raw = driver.call(system=system, user=current_user)
            except Exception as exc:
                error_class = classify(exc)
                if error_class is AIErrorClass.RETRYABLE and not used["backoff"]:
                    used["backoff"] = True
                    self._sleep(0.5 + random.random() * 0.5)  # backoff + jitter
                    continue
                if error_class is AIErrorClass.PROVIDER_DOWN:
                    if cfg.demo_live:
                        raise ProcessingFailure(
                            scope, "provider down nhưng fallback bị khoá (DEMO_LIVE=1)",
                            error_class,
                        ) from exc
                    chain_index += 1
                    if chain_index < len(chain):
                        driver = self._get_driver(chain[chain_index])
                        fallback_used = True  # meta phải lộ ra — UI cần badge, cấm silent switch
                        continue
                raise ProcessingFailure(scope, str(exc), error_class) from exc
            latency_ms = round((time.perf_counter() - started) * 1000, 3)

            # Parse: JSON vỡ → resample thuần đúng 1 lần, KHÔNG đính feedback
            # (nhiễu sinh token, không có gì để "học").
            try:
                parsed = json.loads(raw.text)
            except json.JSONDecodeError as exc:
                if not used["resample"]:
                    used["resample"] = True
                    current_user = user
                    continue
                raise ProcessingFailure(scope, str(exc), AIErrorClass.PARSE_INVALID) from exc

            # Validate: pydantic fail = kết quả được quản trị (không phải lỗi mạng)
            # → repair có feedback đúng 1 lần, cấm coercion/sửa-im-lặng.
            if schema is not None:
                try:
                    output = schema.model_validate(parsed)
                except ValidationError as exc:
                    if not used["repair"]:
                        used["repair"] = True
                        current_user = build_repair_message(
                            user, raw.text, envelope_from_validation_error(exc)
                        )
                        continue
                    raise ProcessingFailure(
                        scope, str(exc), AIErrorClass.SCHEMA_INVALID
                    ) from exc
            else:
                output = parsed

            meta = {
                "provider": raw.provider,
                "request_id": raw.request_id,
                "model": model,
                "cached": False,
                "fallback": fallback_used,
                "latency_ms": latency_ms,
            }
            # Không cache kết quả fallback: key mang model của primary, lưu kết quả
            # của driver khác là "gần đúng" — vi phạm §4.
            if not fallback_used:
                cache.put(key, {"output": parsed, "meta": {
                    "provider": raw.provider, "request_id": raw.request_id, "model": model,
                }})
            self._write_log(cfg, prompt_id=prompt_id, model=model, meta=meta,
                            input_hash=input_hash, parsed=parsed, actor=actor)
            return AIResult(output=output, meta=meta)

    # ---------- helpers ----------

    def _validate(self, parsed: Any, schema: type | None, scope: str, *, repairable: bool) -> Any:
        if schema is None:
            return parsed
        try:
            return schema.model_validate(parsed)
        except ValidationError as exc:
            # Cache hit mà schema fail = schema_version không được bump đúng — fail-closed.
            raise ProcessingFailure(scope, str(exc), AIErrorClass.SCHEMA_INVALID) from exc

    @staticmethod
    def _write_log(cfg: Config, *, prompt_id: str, model: str, meta: dict,
                   input_hash: str, parsed: Any, actor: str | None = None) -> None:
        """JSON-lines vào AI_LOG_DIR. Field whitelist cố định — TUYỆT ĐỐI không
        ghi giá trị *_API_KEY (luật redaction, implement-trace-observability).
        Log hỏng không được làm hỏng business flow (non-blocking)."""
        record = {
            "ts": time.time(),
            "prompt_id": prompt_id,
            "model": model,
            "provider": meta.get("provider"),
            # DISP-18: join audit backend (provider/request_id trong audit_log) ↔ log kỹ thuật.
            # Cache-hit mang request_id của call GỐC (meta lưu trong cache) — cached=true nói rõ.
            "request_id": meta.get("request_id"),
            # DISP-24: attribution — AI được gọi NHÂN DANH ai (backend truyền req.author).
            # Tên người, KHÔNG phải secret; không vào cache_key nên cache vẫn chung cross-actor.
            "actor": actor,
            "latency_ms": meta.get("latency_ms"),
            "input_hash": input_hash,
            "output_id": hashlib.sha256(
                json.dumps(parsed, sort_keys=True, ensure_ascii=False).encode("utf-8")
            ).hexdigest()[:16],
            "cached": meta.get("cached", False),
            "fallback": meta.get("fallback", False),
        }
        try:
            log_dir = Path(cfg.ai_log_dir)
            log_dir.mkdir(parents=True, exist_ok=True)
            with (log_dir / "calls.jsonl").open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(record, ensure_ascii=False) + "\n")
        except OSError:
            pass
