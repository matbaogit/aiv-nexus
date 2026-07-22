"""GET /api/v1/pulse — risk cards (rule engine Lâm) + confirmed items. AI chỉ explain, không tính risk."""
import logging
from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from llm.adapter.facade import explain_pulse_card

from .. import llm_client
from ..db import get_db
from ..models import Blocker, Decision, SourceDocument, Task
from ..rules.engine import VN_TZ, _vn_date, evaluate

router = APIRouter(tags=["pulse"])
logger = logging.getLogger(__name__)

# explain_pulse_card = 1 call LLM/card; Pulse có thể ~19 card → CHỈ explain top-N card đầu
# (list đã được evaluate() sort high→at_risk→watch). Đủ DoD "≥3 risk card", giữ /pulse nhanh;
# card ngoài top-N để ai_explanation=null (roadmap lazy-load, BA-D-002). Cache-first: AIAdapter
# tự lo cache → card đã explain lần trước không tốn call lại.
PULSE_EXPLAIN_TOP_N = 3

# CR-024 (BA-D-012, Phượng chốt): chữ loại nguồn — KHỚP 1-1 frontend/src/lib/wording.ts
# SOURCE_TYPE_LABEL (một nguồn sự thật type-label). Loại lạ/None → "Nguồn" ở _source_label,
# TUYỆT ĐỐI không lộ enum thô (chuỗi snake_case của DB) ra UI.
_TYPE_VN = {
    "status_update": "Cập nhật",
    "meeting_note": "Biên bản họp",
    "volunteer_briefing": "Ghi chú volunteer",
}


def _source_label(stype: str | None, author: str | None, created_at) -> str | None:
    """Nhãn nguồn = LOẠI NGUỒN · NGÀY dd/mm (Lead 18/07: bỏ 'từ {tên}' cho gọn, GIỮ loại nguồn
    làm tín hiệu grounding — card này đến từ Biên bản họp/Cập nhật/Ghi chú volunteer). Vd
    'Biên bản họp · 16/07'. Loại lạ/None → 'Nguồn' (BA-D-012: KHÔNG lộ enum thô). Không ngày →
    chỉ loại. author giữ trong chữ ký cho tương thích caller (không dùng nữa).
    ⚠ Wording thuộc Phượng (CR-024) — rút theo chỉ đạo Lead, đã nhắn Phượng/Đức."""
    head = _TYPE_VN.get(stype or "", "Nguồn")
    day = created_at.astimezone(VN_TZ).strftime("%d/%m") if created_at else ""
    return f"{head} · {day}" if day else head


def fill_source_labels(db: Session, cards: list) -> None:
    """CR-024: điền source_label + created_at cho card có source_id (engine propagate id,
    label cần lookup SourceDocument nên nằm ở tầng API). 1 query batch.

    created_at: bảng tasks/blockers KHÔNG có cột created_at (schema live — không thêm cột
    trước freeze; Đức 08d5776/CR.md), confirmed_at seed = giờ chạy seed (vô nghĩa cho filter)
    → LUÔN lấy thời điểm SỰ KIỆN NGUỒN (SourceDocument.created_at = "ngày trong nguồn") — khớp
    ngày trên label và đúng ý filter "sự kiện tạo". Engine KHÔNG còn propagate created_at (CR-024c).

    Fail-soft: lookup lỗi / nguồn không thấy → label + created_at để None (FE tự nhóm "không rõ
    nguồn"), /pulse KHÔNG được vỡ vì label."""
    try:
        sids = {c.source_id for c in cards if c.source_id}
        if not sids:
            return
        # Fix 18/07 tối: kèm created_days_ago (số NGÀY VN từ sự kiện nguồn tới hôm nay) —
        # FE filter "Tạo hôm nay/hôm qua/tuần này" + sort "Tồn đọng" cần field này (types.ts
        # khai từ đầu, BE chưa gửi ⇒ filter luôn rỗng). max(0,·): nguồn ghi ngày tương lai
        # tính là hôm nay, không cho số âm lọt ra FE.
        today_vn = datetime.now(VN_TZ).date()
        by_id = {s.id: (_source_label(s.type, s.author, s.created_at),
                        s.created_at.isoformat() if s.created_at else None,
                        max(0, (today_vn - _vn_date(s.created_at)).days)
                        if s.created_at else None)
                 for s in db.query(SourceDocument).filter(SourceDocument.id.in_(sids)).all()}
        for c in cards:
            if c.source_id and c.source_id in by_id:
                c.source_label, c.created_at, c.created_days_ago = by_id[c.source_id]
    except Exception as exc:  # noqa: BLE001 — fail-soft có chủ đích, cùng ethos attach_explanations
        logger.warning("fill_source_labels fail-soft: %s", exc)


def attach_explanations(cards: list, *, adapter=None, top_n: int = PULSE_EXPLAIN_TOP_N) -> None:
    """Điền ai_explanation cho top_n card đầu (đã sort bởi evaluate). THUẦN — KHÔNG đụng DB,
    để test được offline (né landmine fixture `db`).

    Fail-soft: lỗi explain 1 card → card đó giữ ai_explanation=null, KHÔNG raise, card khác
    vẫn chạy. AI CHỈ điền ai_explanation — KHÔNG ghi đè suggested_action gốc (hợp đồng DISP-11),
    KHÔNG đổi level/alert/rules (render-operations-pulse: AI limited to explanation only).
    """
    for c in cards[:top_n]:
        try:
            # budget LLM_EXPLAIN_TIMEOUT_S/card (review 18/07): provider treo → LlmTimeout
            # rơi vào fail-soft dưới, /pulse vẫn trả trong ~top_n×budget thay vì treo
            explanation, _suggested, _provider, _request_id = llm_client.call_with_budget(
                explain_pulse_card, llm_client.EXPLAIN_TIMEOUT_S, vars(c), adapter=adapter)
            c.ai_explanation = explanation
        except Exception as exc:  # noqa: BLE001 — fail-soft có chủ đích: card vẫn hiện, không kèm AI
            # review 18/07: pass im lặng làm provider chết thành vô hình — log để còn debug live.
            logger.warning("explain_pulse_card fail-soft (card %s): %s",
                           getattr(c, "item_id", "?"), exc)


@router.get("/pulse")
def get_pulse(db: Session = Depends(get_db)):
    tasks = db.query(Task).filter(Task.state == "confirmed").all()
    blockers = db.query(Blocker).filter(Blocker.state == "confirmed").all()
    decisions = db.query(Decision).filter(Decision.state == "confirmed").all()

    cards = evaluate(tasks, blockers)
    # DISP-24: actor=null CÓ CHỦ ĐÍCH — GET không mang danh tính người xem (không body,
    # FE không gửi header định danh). Adapter chấp nhận null theo thiết kế; muốn attribution
    # ở đây thì FE phải gửi định danh trước đã — không bịa giá trị.
    fill_source_labels(db, cards)  # CR-024: label sự kiện tạo cho filter FE (fail-soft)
    attach_explanations(cards)  # điền ai_explanation cho top-N (fail-soft, cache-first)
    return {
        "risk_cards": [vars(c) for c in cards],
        "confirmed_items": {
            "tasks": [{"id": t.id, "title": t.title, "status": t.status, "owner": t.owner,
                       "deadline_text": t.deadline_text} for t in tasks],
            "blockers": [{"id": b.id, "title": b.title, "type": b.type} for b in blockers],
            "decisions": [{"id": d.id, "title": d.title} for d in decisions],
        },
        # UI-UPGRADE A1b ([nam→duc review], additive — FE cũ không đọc key này vẫn chạy):
        # số liệu cho KPI strip Pulse, khỏi gọi thêm /repository (endpoint đó đòi session).
        "counts": {
            "documents": db.query(SourceDocument).count(),
            "tasks_done": sum(1 for t in tasks if t.status == "done"),
            "tasks_total": len(tasks),
            "blockers_active": len(blockers),
        },
    }
