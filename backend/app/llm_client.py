"""Cầu nối tới adapter LLM (`llm/` — phân vùng Duy Đông) + budget thời gian tầng API.

Dọn 18/07 theo audit Đông: BỎ fallback scripted + BỎ embed()/_scripted_embed() chết.
Adapter thật đã có — import fail là môi trường hỏng, phải NỔ TO (extract.py đổi thành 503
tử tế + audit `extraction_failed`), không lặng lẽ trả dữ liệu giả ("scripted cấm demo").
Chế độ test offline dùng AI_PRIMARY=scripted CỦA llm.adapter — không phải stub ở đây.
"""
import os
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FuturesTimeout

from .schemas import ExtractionResult


class LlmTimeout(Exception):
    """Call LLM vượt budget thời gian — endpoint phải trả lời tử tế, không treo request."""


# Budget thời gian TẦNG API (review 18/07 — ổn định): adapter của Đông có timeout per-call
# riêng; đây là trần CỨNG ở call-site để endpoint không bao giờ treo quá budget khi provider
# treo TCP (demo paste sống trước judge). Đổi qua env, không cần sửa code.
EXTRACT_TIMEOUT_S = float(os.getenv("LLM_EXTRACT_TIMEOUT_S", "45"))
SEARCH_TIMEOUT_S = float(os.getenv("LLM_SEARCH_TIMEOUT_S", "30"))
EXPLAIN_TIMEOUT_S = float(os.getenv("LLM_EXPLAIN_TIMEOUT_S", "8"))
EMBED_TIMEOUT_S = float(os.getenv("LLM_EMBED_TIMEOUT_S", "8"))


def call_with_budget(fn, timeout_s: float, /, *args, **kwargs):
    """Chạy fn trong thread riêng với trần thời gian; quá hạn → LlmTimeout, lỗi gốc giữ nguyên.

    Python không kill được thread — hàm quá hạn vẫn chạy ngầm tới khi tự xong. Chấp nhận
    cho demo: thứ cần bảo đảm là REQUEST trả lời trong budget, không phải tiết kiệm thread.
    Executor mới mỗi call (không pool chung) để thread treo không làm nghẽn call sau.
    """
    ex = ThreadPoolExecutor(max_workers=1)
    try:
        return ex.submit(fn, *args, **kwargs).result(timeout=timeout_s)
    except FuturesTimeout:
        raise LlmTimeout(f"{getattr(fn, '__name__', fn)} quá {timeout_s}s") from None
    finally:
        ex.shutdown(wait=False, cancel_futures=True)


def extract(content: str, actor: str | None = None) -> tuple[ExtractionResult, str, str | None]:
    """→ (extraction, provider, request_id).

    KHÔNG fallback scripted (audit Đông 18/07): ImportError = môi trường hỏng → nổ to,
    extract.py bắt và trả 503 + audit `extraction_failed`. Trước đây lặng lẽ trả dữ liệu
    giả — nếu fire lúc DEMO_LIVE=1 là vi phạm DoD "LLM primary gọi thật".

    `actor` (dispatch 18/07): attribution cho log adapter — ai paste thì log ghi người đó.
    CHỈ truyền actor (logging); author/team/source_type là context PROMPT — đổi là đổi
    cache key + hành vi extraction, không đụng trước freeze nếu Đông không yêu cầu.
    """
    from llm.adapter import complete_structured  # nổ to nếu thiếu — xem docstring

    result, provider, request_id = complete_structured(
        prompt_id="extract_update", input_text=content, schema=ExtractionResult, actor=actor
    )
    return result, provider, request_id
