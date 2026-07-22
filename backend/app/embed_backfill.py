"""Backfill embedding cho task/blocker confirmed còn thiếu vector (CR-022, DISP-28).

Chạy:  python -m app.embed_backfill

Query Task + Blocker state=confirmed AND embedding IS NULL → embed(title) qua
llm.embedding.embed_text (cache-first) → UPDATE embedding. Vector này để CR-015 link
blocker↔task chạy thật (dense retrieval / dedupe cần record có embedding).

- IDEMPOTENT: chỉ đụng record THIẾU vector (embedding IS NULL) → chạy lại là no-op.
- FAIL-SOFT: embed lỗi / thiếu GEMINI_API_KEY → log, BỎ QUA record đó (giữ NULL), KHÔNG
  vỡ batch — record khác vẫn backfill; lần chạy sau retry record còn NULL (cache-first).

Reconcile DISP-25 (embed-at-seed): 2 đường KHÔNG đè nhau — seed-embed điền lúc seed,
backfill này bắt record PASTE-LIVE (hoặc seed chạy lúc thiếu key) còn thiếu vector. Cả hai
idempotent theo 'embedding IS NULL'. Nam móc script vào make reset/seed như bước hậu-seed
(spec §backfill chọn đây là đường chính; seed-embed chỉ là pre-fill sớm).
"""
import logging

from .db import SessionLocal
from .models import Blocker, Task

logger = logging.getLogger(__name__)

# Chỉ Task/Blocker tham gia vector link (Decision không — CR-015, đồng bộ seed._EMBED_FACT_KEYS).
_BACKFILL_MODELS = (Task, Blocker)


def _embed_or_none(text: str):
    """Embed fail-soft: lỗi/thiếu key → None (record giữ NULL, không tính là điền, không raise).
    Cache-first (llm.embedding) → record đã embed lần trước không tốn call lại."""
    try:
        from llm.embedding import embed_text
        return embed_text(text)
    except Exception as exc:  # noqa: BLE001 — 1 record lỗi KHÔNG được chặn cả batch
        logger.warning("backfill embed fail-soft %r: %s", (text or "")[:40], exc)
        return None


def backfill(db) -> dict:
    """Điền embedding cho task/blocker confirmed đang NULL. Trả {table: {seen, filled}}.

    seen = số record thiếu vector tìm được; filled = số record embed thành công lần này
    (seen - filled = số embed lỗi, giữ NULL để lần sau retry)."""
    stats: dict = {}
    for model in _BACKFILL_MODELS:
        rows = db.query(model).filter(
            model.state == "confirmed", model.embedding.is_(None)).all()
        filled = 0
        for row in rows:
            vec = _embed_or_none(row.title)
            if vec is not None:
                row.embedding = vec
                filled += 1
        stats[model.__tablename__] = {"seen": len(rows), "filled": filled}
    # KHÔNG backfill source_documents ở đây: bảng BẤT BIẾN (trigger reject_mutation chặn UPDATE)
    # → UPDATE embedding bị RAISE, và vì chạy trước commit sẽ làm hỏng cả backfill task/blocker.
    # Embedding source CHỈ set được lúc INSERT (seed._seed_sources đã embed content). Sources cũ
    # chưa embed thì dùng keyword-source (đủ tra kho dữ liệu); muốn vector-source phải seed lại.
    db.commit()
    return stats


def run() -> dict:
    db = SessionLocal()
    try:
        stats = backfill(db)
    finally:
        db.close()
    filled = sum(s["filled"] for s in stats.values())
    seen = sum(s["seen"] for s in stats.values())
    print(f"embed_backfill: filled {filled}/{seen} confirmed record thiếu vector — {stats}")
    return stats


if __name__ == "__main__":
    run()
