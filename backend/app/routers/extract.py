"""POST /api/v1/extract — owner: Đức (orchestration) + Duy Đông (llm).

CR-015 §1: record qua ĐỦ 2 gate (schema validate + evidence) được AUTO-COMMIT thẳng
(state='confirmed', confirmed_by='system:auto') — vào Pulse/Search ngay, không còn bước
người bấm Confirm. Human oversight chuyển sang hậu kiểm (PATCH/DELETE /records — records.py).
Bất biến evidence GIỮ NGUYÊN: fact không trích được từ nguồn không bao giờ chạm DB.
"""
import json
import logging
import unicodedata
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import linking, llm_client
from ..auth import require_session
from ..db import get_db
from ..deadline import resolve_deadline
from ..evidence import filter_by_evidence
from ..models import AuditLog, Blocker, Decision, SourceDocument, Task
from ..schemas import ExtractRequest, ExtractResponse

# demo gate 18/07: extract là endpoint GHI (auto-commit) + gọi LLM → đòi session
router = APIRouter(tags=["extract"], dependencies=[Depends(require_session)])
logger = logging.getLogger(__name__)


def _embed_or_none(text: str):
    """Embedding fail KHÔNG được vỡ auto-commit (CR-015 fail-soft, hợp đồng DISP-12v2):
    lỗi → None, record vẫn lưu, linking bỏ qua vector thiếu và retry sau (hậu kiểm).

    Dùng ĐÚNG llm.embedding.embed_text như app/linking.py — vector lưu và vector so
    lúc dedupe/link phải CÙNG không gian. (Bug 18/07: llm_client.embed rơi stub scripted
    vì llm.adapter không export embed_text → vector DB trực giao với vector Gemini,
    cosine ≈ 0, dedupe không bao giờ merge.)"""
    try:
        from llm.embedding import embed_text
        # budget 8s/embed (LLM_EMBED_TIMEOUT_S): provider treo TCP cũng không giữ extract quá lâu
        return llm_client.call_with_budget(embed_text, llm_client.EMBED_TIMEOUT_S, text)
    except Exception as exc:  # noqa: BLE001 — review 18/07: bắt RỘNG có chủ đích. Extract là
        # đường never-cut; embed lỗi KIỂU GÌ (timeout, network, bug driver) cũng không được 500 —
        # trước đây chỉ bắt MissingCredentials/ProcessingFailure nên lỗi lạ vẫn vỡ auto-commit.
        logger.warning("embed fail-soft (%r): %s", text[:40], exc)
        return None


@router.post("/extract", response_model=ExtractResponse)
def extract_update(req: ExtractRequest, db: Session = Depends(get_db)):
    src = SourceDocument(type=req.type, content=req.content, author=req.author, team=req.team)
    db.add(src)
    db.flush()

    # Budget thời gian (review 18/07 — ổn định): call LLM có trần cứng LLM_EXTRACT_TIMEOUT_S.
    # Quá hạn / provider lỗi → rollback source vừa flush (paste lại là sạch, không orphan),
    # audit extraction_failed, trả 503 MỘT CÂU tiếng Việt — không treo, không stacktrace.
    try:
        result, provider, request_id = llm_client.call_with_budget(
            llm_client.extract, llm_client.EXTRACT_TIMEOUT_S, req.content,
            actor=req.author)  # dispatch 18/07: log adapter có attribution người paste
    except Exception as exc:  # noqa: BLE001 — mọi kiểu lỗi extract đều phải ra lời tử tế
        db.rollback()
        logger.exception("extract LLM fail (%s)", type(exc).__name__)
        db.add(AuditLog(event="extraction_failed", detail=json.dumps(
            {"error": type(exc).__name__, "detail": str(exc)[:200],
             "author": req.author, "content_len": len(req.content)}, default=str)))
        db.commit()
        raise HTTPException(
            status_code=503,
            detail="Hệ thống đang bận hoặc gặp sự cố khi xử lý. Vui lòng thử lại sau ít phút.",  # wording Phượng chốt 18/07
        ) from exc

    # Evidence gate — không trích được từ chính nguồn này thì không tạo record (docs/BA/01 §1).
    # Chạy TRƯỚC mọi db.add: record bị loại không bao giờ chạm DB.
    result, dropped = filter_by_evidence(result, req.content)

    # CR-015: confirmed do HỆ THỐNG đặt sau khi qua validate + evidence.
    # CHECK ck_*_confirm_coherent buộc confirmed_at NOT NULL khi state='confirmed'.
    auto = dict(state="confirmed",
                confirmed_at=datetime.now(timezone.utc),
                confirmed_by="system:auto")

    # Guard chống trùng 18/07 tối (fix "paste lại mẫu → record nhân bản" — 7 bản QR):
    # task/decision trùng ĐÚNG title (NFC/casefold/strip) với record confirmed → TÁI DÙNG
    # bản ghi cũ (id cũ vào record_ids, FE hiện "Đã có trong kho"), không tạo mới.
    # CHỈ exact match — không đoán mờ (triết lý no-threshold; gộp mờ đã có riêng cho blocker).
    def _norm_title(s: str) -> str:
        return unicodedata.normalize("NFC", s).strip().casefold()

    existing_tasks = {_norm_title(r.title): r for r in
                      db.query(Task).filter(Task.state == "confirmed").all()}
    existing_decisions = {_norm_title(r.title): r for r in
                          db.query(Decision).filter(Decision.state == "confirmed").all()}
    # slot theo THỨ TỰ item trong extraction (FE zip record_ids theo vị trí):
    # ("new", row) = tạo mới · ("reused", row-từ-DB) = tái dùng bản cũ.
    # Trùng NGAY TRONG một tin nhắn: item sau trỏ vào row mới của item trước (id còn None
    # trước flush) → coi là "new" slot chung, KHÔNG vào reused (nó chưa từng nằm trong kho).
    task_slots: list[tuple[str, Task]] = []
    decision_slots: list[tuple[str, Decision]] = []

    saved: dict[str, list] = {"tasks": [], "decisions": []}
    for t in result.tasks:
        dup = existing_tasks.get(_norm_title(t.title))
        if dup is not None:
            task_slots.append(("reused" if dup.id is not None else "new", dup))
            continue
        row = Task(title=t.title, status=t.status, owner=t.owner, team=t.team,
                   deadline_text=t.deadline_text, source_quote=t.source_quote,
                   # CR-027: quy đổi ngày TƯỜNG MINH ("19/7") → deadline_at để R03/R06/R07
                   # thấy được record paste sống; không tường minh → None (hành vi cũ)
                   deadline_at=resolve_deadline(t.deadline_text, src.created_at),
                   source_id=src.id,
                   embedding=_embed_or_none(t.title),  # CR-015: embed title (thứ blocker reference tới)
                   **auto)
        db.add(row)
        saved["tasks"].append(row)
        existing_tasks[_norm_title(t.title)] = row
        task_slots.append(("new", row))
    for d in result.decisions:
        dup = existing_decisions.get(_norm_title(d.title))
        if dup is not None:
            decision_slots.append(("reused" if dup.id is not None else "new", dup))
            continue
        row = Decision(title=d.title, rationale=d.rationale, decided_by=d.decided_by,
                       source_quote=d.source_quote, source_id=src.id, **auto)
        db.add(row)
        saved["decisions"].append(row)
        existing_decisions[_norm_title(d.title)] = row
        decision_slots.append(("new", row))

    db.flush()
    committed: dict[str, list] = {
        "tasks": [r.id for _, r in task_slots],
        "blockers": [],
        "decisions": [r.id for _, r in decision_slots],
    }
    reused_tasks = [{"id": str(r.id), "title": r.title}
                    for kind_, r in task_slots if kind_ == "reused"]
    reused_decisions = [{"id": str(r.id), "title": r.title}
                        for kind_, r in decision_slots if kind_ == "reused"]

    db.add(AuditLog(event="source_created", detail=json.dumps({"source_id": src.id}, default=str)))
    db.add(AuditLog(event="extraction_run", detail=json.dumps(
        {"source_id": src.id, "provider": provider, "request_id": request_id,
         "evidence_rejected": dropped}, default=str)))
    # Record chính (source/task/decision) commit XONG rồi mới gọi linking —
    # hợp đồng DISP-12v2: các hàm linking tự commit phần của chúng.
    db.commit()

    # ── CR-015 §2/§3 (DISP-12v2, Đông — ghép theo CR-018): blocker KHÔNG db.add trực tiếp
    # nữa mà đi qua dedupe (gộp vào blocker cùng điều kiện chặn đã có) → link ↔ task
    # cùng reference → auto-create Person/Team từ mention.
    # Review 18/07 (Nam duyệt): linking fail-soft THEO TỪNG ĐƠN VỊ — 1 blocker/resolve gãy
    # thì rollback phần dở, log ERROR + ghi vào audit, làm tiếp phần còn lại. Trước đây
    # ReadbackError nổ to (hợp đồng DISP-12v2 gốc) → task/decision ĐÃ commit và hiện trên
    # Pulse nhưng audit extraction_confirmed mất + client 500 (partial state, hụt UAT-10).
    # KHÔNG claim thành công cho phần chưa verify: record_ids cuối vẫn là read-back từ DB.
    linking_errors: list[str] = []
    reused_blockers: list[dict] = []
    for b in result.blockers:
        try:
            candidates = db.query(Blocker).filter(Blocker.state == "confirmed").all()
            res = linking.dedupe_or_create_blocker(db, dict(
                title=b.title, type=b.type, affected_work=b.affected_work,
                dependency_owner_or_team=b.dependency_owner_or_team,
                deadline_text=b.deadline_text, suggested_action=b.suggested_action,
                # CR-027: như task — chỉ ngày tường minh; merge giữ deadline blocker gốc
                deadline_at=resolve_deadline(b.deadline_text, src.created_at),
                source_quote=b.source_quote, source_id=src.id,
                # embedding = TITLE (điều kiện chặn) — decide_blocker_merge so title-mới vs vector
                # candidate, nên vector lưu phải cùng không gian title. (Ghi chú models.py nói
                # affected_work — stale, Lâm/Đông sync lại; link ↔ task embed live từng item, không dùng cột này.)
                embedding=_embed_or_none(b.title), **auto), candidates)
            committed["blockers"].append(res.blocker.id)
            if res.action == "merged":
                # dedupe-trùng: FE hiện "Đã có trong kho" + ẩn nút gỡ (gỡ nhầm blocker cũ = mất data)
                reused_blockers.append({"id": str(res.blocker.id), "title": res.blocker.title})
            tasks_wv = [(t.id, t.title, t.embedding)
                        for t in db.query(Task).filter(Task.state == "confirmed",
                                                       Task.embedding.isnot(None)).all()]
            linking.link_blocker_to_tasks(db, res.blocker, tasks_wv)
            if b.dependency_owner_or_team:
                # mapping tạm: dependency owner coi là Team (demo story: Design/Nội dung…);
                # Đông refine person-vs-team sau nếu cần
                linking.resolve_team(db, b.dependency_owner_or_team, res.blocker.id,
                                     "dependency_owner_or_team")
        except Exception as exc:  # noqa: BLE001 — fail-soft có chủ đích (Nam duyệt 18/07)
            db.rollback()
            logger.error("linking blocker %r fail-soft: %s", b.title[:40], exc)
            linking_errors.append(f"blocker {b.title[:40]}: {type(exc).__name__}")
    # Chiều NGƯỢC (luồng demo Lead 18/07): task MỚI đối chiếu blocker ĐANG MỞ trong kho
    # → "việc bạn vừa nhắn đang bị chặn bởi ai". Cặp đã link chiều xuôi (blocker cùng
    # request) bị skip idempotent trong linking — không nhân đôi. Fail-soft per-task.
    for row in saved["tasks"]:
        try:
            open_blockers = db.query(Blocker).filter(Blocker.state == "confirmed").all()
            linking.link_task_to_open_blockers(db, row, open_blockers)
        except Exception as exc:  # noqa: BLE001 — fail-soft có chủ đích, như blocker loop
            db.rollback()
            logger.error("reverse-link task %s fail-soft: %s", row.id, exc)
            linking_errors.append(f"reverse-link task: {type(exc).__name__}")
    for row in saved["tasks"]:
        try:
            if row.owner:
                linking.resolve_person(db, row.owner, row.id, "owner")
            if row.team:
                linking.resolve_team(db, row.team, row.id, "team")
        except Exception as exc:  # noqa: BLE001 — enrichment, không được kéo sập extract
            db.rollback()
            logger.error("resolve task %s fail-soft: %s", row.id, exc)
            linking_errors.append(f"resolve task: {type(exc).__name__}")
    for row in saved["decisions"]:
        try:
            if row.decided_by:
                linking.resolve_person(db, row.decided_by, row.id, "decided_by")
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            logger.error("resolve decision %s fail-soft: %s", row.id, exc)
            linking_errors.append(f"resolve decision: {type(exc).__name__}")
    try:
        if req.author:
            linking.resolve_person(db, req.author, src.id, "author")
        if req.team:
            linking.resolve_team(db, req.team, src.id, "team")
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        logger.error("resolve source author/team fail-soft: %s", exc)
        linking_errors.append(f"resolve source: {type(exc).__name__}")

    # IA 18/07 đêm (additive): lộ link blocker↔task đã ghi để Inbox HIỂN THỊ tham chiếu
    # (yêu cầu Lead: "cần thấy được các đầu việc liên quan"). Read-back từ bảng thật,
    # 1 query IN — không N+1 (codex); lỗi → links rỗng, không kéo sập extract.
    links_out: list[dict] = []
    try:
        if committed["blockers"] or committed["tasks"]:
            from sqlalchemy import func, or_

            from ..models_linking import BlockerTaskLink
            # CẢ 2 CHIỀU trong 1 query OR (không dup: mỗi link 1 hàng) + JOIN Blocker
            # để FE hiện "bị chặn bởi ai"; count đếm TOÀN bảng theo blocker (không chỉ
            # request này — blocker cũ đã chặn 2 việc, thêm 1 là phải hiện 3).
            rows = (db.query(BlockerTaskLink, Task.title,
                             Blocker.title, Blocker.dependency_owner_or_team)
                    .join(Task, Task.id == BlockerTaskLink.task_id)
                    .join(Blocker, Blocker.id == BlockerTaskLink.blocker_id)
                    .filter(or_(BlockerTaskLink.blocker_id.in_(committed["blockers"] or [None]),
                                BlockerTaskLink.task_id.in_(committed["tasks"] or [None])))
                    .order_by(BlockerTaskLink.similarity.desc()).all())
            blocker_ids = {l.blocker_id for l, *_ in rows}
            counts = dict(
                db.query(BlockerTaskLink.blocker_id, func.count(BlockerTaskLink.task_id.distinct()))
                .filter(BlockerTaskLink.blocker_id.in_(blocker_ids))
                .group_by(BlockerTaskLink.blocker_id).all()) if blocker_ids else {}
            links_out = [{
                "blocker_id": str(l.blocker_id), "task_id": str(l.task_id),
                "task_title": t_title, "affected_item": l.affected_item,
                "similarity": float(l.similarity),
                # additive 18/07 tối (luồng demo Lead): chiều task-mới cần biết bị chặn bởi ai
                "blocker_title": b_title, "blocker_owner": b_owner,
                "blocked_task_count": int(counts.get(l.blocker_id, 0)),
            } for l, t_title, b_title, b_owner in rows]
    except Exception as exc:  # noqa: BLE001 — hiển thị phụ, fail-soft
        logger.warning("links read-back fail-soft: %s", exc)

    # Audit auto-commit — giữ tên event 'extraction_confirmed' (DoD không đổi); chốt SAU
    # linking để committed.blockers là id THẬT sau dedupe (merged → id blocker gốc).
    # LUÔN ghi được kể cả linking gãy giữa chừng (fail-soft ở trên) — kèm linking_errors
    # để trace lỗi ngay trong audit thay vì chỉ trong log.
    if any(committed.values()):
        detail = {"source_id": src.id, "mode": "auto", "confirmed_by": "system:auto",
                  "confirmed": committed}
        if reused_tasks or reused_decisions or reused_blockers:
            # guard chống trùng: ghi rõ record nào là TÁI DÙNG (không tạo mới) — trace được
            detail["reused"] = {"tasks": reused_tasks, "decisions": reused_decisions,
                                "blockers": reused_blockers}
        if linking_errors:
            detail["linking_errors"] = linking_errors
        db.add(AuditLog(event="extraction_confirmed", detail=json.dumps(detail, default=str)))
        db.commit()

    # Read-back (giữ nguyên theo CR-015): record_ids trả về là thứ đọc LẠI từ DB ở state
    # confirmed — không báo "đã lưu" dựa trên object trong bộ nhớ trước commit.
    db.expire_all()
    record_ids: dict[str, list] = {}
    for key, model in (("tasks", Task), ("blockers", Blocker), ("decisions", Decision)):
        ids = committed[key]
        if not ids:
            record_ids[key] = []
            continue
        # Giữ NGUYÊN THỨ TỰ committed (= thứ tự item trong extraction) — SQL IN không bảo đảm
        # thứ tự, mà FE zip record_ids theo vị trí; trả theo thứ tự DB là nút Gỡ xóa NHẦM record.
        found = {r.id for r in db.query(model)
                 .filter(model.id.in_(ids), model.state == "confirmed").all()}
        record_ids[key] = [i for i in ids if i in found]

    return ExtractResponse(source_id=src.id, provider=provider,
                           request_id=request_id, extraction=result,
                           record_ids=record_ids, links=links_out,
                           reused_blockers=reused_blockers,
                           reused_tasks=reused_tasks,
                           reused_decisions=reused_decisions)
