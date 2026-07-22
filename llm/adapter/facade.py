# llm/adapter/facade.py — điểm NỐI duy nhất prompts ↔ adapter, đúng chữ ký mà
# backend/app/llm_client.py (Đức) đã gọi:
#     result, provider, request_id = complete_structured(
#         prompt_id="extract_update", input_text=content, schema=ExtractionResult)
# Facade chỉ nối — không thêm logic retry/cache riêng (đã nằm trong AIAdapter),
# KHÔNG nuốt lỗi: ProcessingFailure/DemoLiveViolation nổ lên cho backend xử lý.
from __future__ import annotations

import html
import re
from typing import Any, Sequence

from llm.adapter.base import AIAdapter
from llm.adapter.budget import CallBudget
from llm.config import Config
from llm.prompts.loader import render_prompt
from llm.schemas.pulse import PulseExplanation
from llm.schemas.search import AnswerStatus, SearchAnswer


def complete_structured(
    *,
    prompt_id: str,
    input_text: str,
    schema: type,
    author: str | None = None,
    team: str | None = None,
    source_id: str | None = None,
    source_type: str = "status_update",
    created_at: str | None = None,
    adapter: AIAdapter | None = None,
    budget: CallBudget | None = None,
    actor: str | None = None,
) -> tuple[Any, str, str | None]:
    """→ (output đã validate qua `schema`, provider thật, request_id).

    Metadata caller không đưa thì điền chuỗi rỗng — template chỉ cần đủ
    input_vars, KHÔNG bịa giá trị thay người gọi. `actor` (DISP-24): AI gọi nhân
    danh ai — chỉ vào log attribution, KHÔNG vào cache key.
    """
    rendered = render_prompt(
        prompt_id,
        {
            "source_id": source_id or "",
            "source_type": source_type or "",
            "author": author or "",
            "team": team or "",
            "created_at": created_at or "",
            "source_text": input_text,
        },
    )
    result = (adapter or AIAdapter()).complete(
        prompt_id=rendered.prompt_id,
        prompt_version=rendered.prompt_version,
        prompt_hash=rendered.prompt_hash,
        system=rendered.system,
        user=rendered.user,
        schema=schema,
        scope="EXTRACTION",
        budget=budget or CallBudget.for_scope("extract"),
        actor=actor,
    )
    return result.output, result.meta["provider"], result.meta["request_id"]


def compose_search_answer(
    question: str,
    evidence: list[dict],
    *,
    adapter: AIAdapter | None = None,
    budget: CallBudget | None = None,
    actor: str | None = None,
) -> tuple[str | None, list[str], str | None, str | None]:
    """Memory Search composer (DISP-09) → (answer, used_ids, provider, request_id).

    answer=None nghĩa là no-evidence — backend đặt no_evidence=true và render câu
    từ chối cố định từ env NO_EVIDENCE_MESSAGE (llm/ không hardcode chuỗi đó).
    evidence: list {id, quote, type, created_at, record_title?, owner_or_author?, deadline?}
    (record_title/owner_or_author — DISP-27: context "ai/của ai"; deadline — PART 2
    18/07: deadline_text verbatim cho rule 8 v1.2.0. None/thiếu thì attr không render).
    """
    if not evidence:
        # Chắc chắn từ chối → không đốt call model (research §2)
        return None, [], None, None

    # Escape XML mọi giá trị chèn vào block — quote là text người dùng viết,
    # không được phép tự sinh/đóng tag evidence (prompt injection qua nguồn).
    esc = lambda value: html.escape(str(value))  # noqa: E731 — &→&amp;, <→&lt;, >→&gt;, "→&quot;

    def _block(e: dict) -> str:
        attrs = [f'id="{esc(e["id"])}"', f'type="{esc(e.get("type", ""))}"',
                 f'created_at="{esc(e.get("created_at", ""))}"']
        # DISP-27: chỉ render attr khi có giá trị — attr rỗng làm model tưởng "owner là chuỗi rỗng"
        if e.get("record_title"):
            attrs.append(f'record_title="{esc(e["record_title"])}"')
        if e.get("owner_or_author"):
            attrs.append(f'owner_or_author="{esc(e["owner_or_author"])}"')
        # PART 2 (dispatch 18/07): rule 8 prompt v1.2.0 đọc attr deadline (deadline_text
        # verbatim); vắng attr = "không có hạn ghi nhận" nên chỉ render khi thật sự có giá trị.
        if e.get("deadline"):
            attrs.append(f'deadline="{esc(e["deadline"])}"')
        # Answer tổng hợp (v1.4.0, 18/07): attr VẬN HÀNH cho câu trả lời giàu thông tin —
        # affected_work (việc ảnh hưởng), depends_on (ai tháo gỡ), status, last_update, age_days
        # (tồn tại bao lâu), suggested_action (ĐỀ XUẤT — prompt gắn nhãn "Khuyến nghị").
        # Chỉ render khi CÓ giá trị (attr rỗng làm model tưởng field trống là fact).
        for key in ("affected_work", "depends_on", "status", "last_update", "age_days",
                    "suggested_action"):
            val = e.get(key)
            if val not in (None, ""):
                attrs.append(f'{key}="{esc(val)}"')
        return f"<evidence {' '.join(attrs)}>{esc(e['quote'])}</evidence>"

    evidence_blocks = "\n".join(_block(e) for e in evidence)
    rendered = render_prompt(
        "search_answer", {"question": question, "evidence_blocks": evidence_blocks}
    )
    result = (adapter or AIAdapter()).complete(
        prompt_id=rendered.prompt_id,
        prompt_version=rendered.prompt_version,
        prompt_hash=rendered.prompt_hash,
        system=rendered.system,
        user=rendered.user,
        schema=SearchAnswer,
        scope="QUERY",
        budget=budget or CallBudget.for_scope("search"),
        actor=actor,
    )
    output: SearchAnswer = result.output
    provider = result.meta["provider"]
    request_id = result.meta["request_id"]

    # HẬU KIỂM BẰNG CODE (fail-closed — không tin model tự khai):
    # citation ⊆ evidence đã cấp là gate cứng (enforce-schema-evidence-gates);
    # ANSWERED phải có answer + ids không rỗng. Vi phạm → hạ về no-evidence.
    allowed_ids = {e["id"] for e in evidence}
    used_ids = list(output.supporting_ids)
    if (
        output.answer_status is not AnswerStatus.answered
        or output.answer is None
        or not used_ids
        or not set(used_ids) <= allowed_ids
    ):
        return None, [], provider, request_id
    # v1.3.0: đổi mã inline [EV-x] → [1][2] theo thứ tự xuất hiện; used_ids trả về đã SẮP theo
    # số → backend build sources cùng thứ tự (sources[n-1] = trích dẫn [n]). Fail-closed ở trên
    # giữ nguyên (renumber chỉ chạm vị trí, không đổi tập citation).
    answer, used_ids = _renumber_inline_citations(output.answer, used_ids)
    return answer, used_ids, provider, request_id


_EV_MARKER = re.compile(r"\[(EV-\d+)\]")


def _renumber_inline_citations(answer: str, used_ids: list[str]) -> tuple[str, list[str]]:
    """v1.3.0 — đổi mã [EV-x] trong answer → [1][2] theo THỨ TỰ XUẤT HIỆN; trả (answer_mới,
    used_ids sắp lại khớp số). Robust cho model đặt sai:
    - Mã KHÔNG thuộc used_ids (model bịa/lệch) → GỠ BỎ (không để mã lạ ra UI).
    - used_id có trong citation nhưng KHÔNG đánh dấu inline → dồn cuối (vẫn có số + nguồn hiện).
    - answer không có mã nào → giữ nguyên answer (FE hiện không số); used_ids giữ nguyên tập.
    """
    allowed = set(used_ids)
    order: list[str] = []
    for m in _EV_MARKER.finditer(answer):
        ev = m.group(1)
        if ev in allowed and ev not in order:
            order.append(ev)
    for ev in used_ids:  # citation không đánh dấu inline → thêm cuối, giữ đủ nguồn
        if ev not in order:
            order.append(ev)
    number_of = {ev: i + 1 for i, ev in enumerate(order)}
    new_answer = _EV_MARKER.sub(
        lambda m: f"[{number_of[m.group(1)]}]" if m.group(1) in number_of else "", answer)
    # dọn khoảng trắng thừa do gỡ mã lạ (mã hợp lệ không bị ảnh hưởng)
    new_answer = re.sub(r"\s{2,}", " ", new_answer)
    new_answer = re.sub(r"\s+([.,;:])", r"\1", new_answer).strip()
    return new_answer, order


_CARD_REQUIRED_FIELDS = ("level", "item_kind", "title", "alert", "source_quote")


def explain_pulse_card(
    card: dict,
    *,
    adapter: AIAdapter | None = None,
    budget: CallBudget | None = None,
    actor: str | None = None,
) -> tuple[str | None, str | None, str | None, str | None]:
    """Pulse explain (DISP-11) → (explanation, suggested_action, provider, request_id).

    Hợp đồng với backend (Đức):
    - AI CHỈ điền `ai_explanation` — risk level/alert do rule engine tính, hàm này
      không nhận cũng không trả về risk.
    - `suggested_action` trả về CHỈ là bản diễn đạt để hiển thị phụ — backend KHÔNG
      ghi đè field suggested_action gốc của extraction bằng output này.
    - Lỗi (ProcessingFailure, BudgetExceeded...) ĐỂ NỔ LÊN — backend bắt và fail-soft:
      ai_explanation=None, card vẫn hiện, không 500.
    - GIỚI HẠN hậu kiểm: nếu model diễn đạt suggested_action lệch hẳn người/nội dung so
      với card gốc thì code KHÔNG kiểm được — guardrail nằm ở RULES của prompt, và ở
      chỗ card gốc luôn giữ nguyên field suggested_action extraction (điểm trên).
    """
    missing = [f for f in _CARD_REQUIRED_FIELDS if not card.get(f)]
    if missing:
        raise ValueError(f"card thiếu field bắt buộc: {', '.join(missing)}")

    esc = lambda value: html.escape(str(value))  # noqa: E731 — chống injection như DISP-10
    lines = [
        f'<card level="{esc(card["level"])}" type="{esc(card["item_kind"])}" '
        f'rules="{esc(",".join(card.get("rules") or []))}">',
        f"<title>{esc(card['title'])}</title>",
        f"<alert>{esc(card['alert'])}</alert>",
        f"<source_quote>{esc(card['source_quote'])}</source_quote>",
    ]
    if card.get("suggested_action"):
        lines.append(f"<suggested_action>{esc(card['suggested_action'])}</suggested_action>")
    lines.append("</card>")
    rendered = render_prompt("pulse_explain", {"card_block": "\n".join(lines)})

    result = (adapter or AIAdapter()).complete(
        prompt_id=rendered.prompt_id,
        prompt_version=rendered.prompt_version,
        prompt_hash=rendered.prompt_hash,
        system=rendered.system,
        user=rendered.user,
        schema=PulseExplanation,
        scope="PULSE_EXPLAIN",
        budget=budget or CallBudget.for_scope("pulse_explain"),
        actor=actor,
    )
    output: PulseExplanation = result.output
    provider = result.meta["provider"]
    request_id = result.meta["request_id"]

    explanation = output.explanation.strip()
    if not explanation:  # hậu kiểm code: toàn khoảng trắng = hỏng → card hiện không kèm AI
        return None, None, provider, request_id
    action = output.suggested_action.strip() if output.suggested_action else None
    return explanation, action or None, provider, request_id


def hybrid_retrieve(
    question: str,
    candidates: Sequence,          # [(id, embedding|None), ...] — backend cấp (KHÔNG query DB ở đây)
    sparse_ranked: Sequence,       # [id, ...] theo FTS rank (Lâm) — backend cấp
    *,
    top_k: int = 8,
    rrf_k: int = 60,
    config: Config | None = None,
) -> list:
    """Hybrid retrieval khi SEARCH_VECTOR=on (DISP-26): dense (embed câu hỏi ⊕ cosine vs
    embedding record) fuse với sparse (FTS) bằng RRF → top_k id. Trả list id; backend map
    ngược record → CÙNG evidence pack + compose_search_answer (giữ nguyên fail-closed
    citation ⊆ evidence + refusal).

    Fail-soft dense: embed câu hỏi lỗi (Gemini down / thiếu key) → degrade về SPARSE-ONLY,
    search vẫn chạy, không nổ. KHÔNG query DB — candidates + sparse_ranked do backend truyền.
    """
    from llm import retrieval
    try:
        from llm.embedding import cosine_similarity, embed_text
        qvec = embed_text(question, config=config)
        dense_ranked = retrieval.dense_rank(qvec, candidates, cosine=cosine_similarity)
    except Exception:  # noqa: BLE001 — dense fail-soft: degrade về sparse-only, không chặn search
        dense_ranked = []
    fused = retrieval.rrf_fuse(sparse_ranked, dense_ranked, k=rrf_k)
    return fused[:top_k]
