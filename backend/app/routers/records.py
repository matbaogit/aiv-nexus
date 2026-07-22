"""/api/v1/records — hậu kiểm (CR-015) + confirm gate legacy.

Owner: Đức (API orchestration + audit) — CR-015 auto-commit do Nam làm (takeover CR-018).

CR-015: record hợp lệ được extract.py AUTO-COMMIT, người không còn gate tiền kiểm.
Router này là chỗ HẬU KIỂM: PATCH sửa field nghiệp vụ / DELETE gỡ record sai — mọi thao tác
ghi audit cùng transaction. `source_quote`/`state`/`source_id`/`embedding` là bất biến qua API.

POST /records/confirm GIỮ NGUYÊN cho record 'draft' còn sót (fail-validate không tạo record
nữa nên gần như không dùng — UI đã bỏ nút Confirm theo CR-015).

Hai điểm cứng giữ từ bản gate (áp cho cả hậu kiểm):
- Idempotent: replay không đổi gì thì KHÔNG ghi thêm audit row.
- Read-back: sau commit đọc LẠI từ DB rồi mới trả về — tách "đã nhận lệnh" khỏi "đã lưu
  thật" (implement-readback-verification).
"""
import json
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import llm_client
from ..auth import require_session
from ..db import get_db
from ..deadline import resolve_deadline
from ..models import Action, AuditLog, Blocker, Decision, SourceDocument, Task
from ..rules.engine import VN_TZ
from ..schemas import ConfirmRequest, RecordPatch, TaskCreate

# demo gate 18/07: cả router là hậu kiểm GHI (confirm/PATCH/DELETE/refine) → đòi session
router = APIRouter(tags=["records"], dependencies=[Depends(require_session)])
logger = logging.getLogger(__name__)

_MODELS = {"tasks": Task, "blockers": Blocker, "decisions": Decision}

# Hậu kiểm CR-015: field nghiệp vụ sửa được theo kind — phần giao với RecordPatch (schemas.py)
# CR-032: tasks thêm description/start_at (form Tạo/Cập nhật công việc — cột CR-031)
_EDITABLE = {
    "tasks": {"title", "status", "owner", "team", "deadline_text", "description", "start_at"},
    "blockers": {"title", "type", "affected_work", "dependency_owner_or_team",
                 "deadline_text", "suggested_action"},
    "decisions": {"title", "rationale", "decided_by"},
}

# refine (chat) chỉ đụng field CHI TIẾT — KHÔNG đổi title (title = danh tính record; đổi tên
# là thao tác chủ đích qua PATCH, không phải refine trò chuyện). apply_record_patch validate lại.
_REFINABLE = {kind: fields - {"title"} for kind, fields in _EDITABLE.items()}


def _get_or_404(db: Session, kind: str, record_id: uuid.UUID):
    model = _MODELS.get(kind)
    if model is None:
        raise HTTPException(404, f"kind phải là một trong {sorted(_MODELS)}")
    row = db.get(model, record_id)
    if row is None:
        raise HTTPException(404, f"{kind[:-1]} {record_id} không tồn tại")
    return model, row


def apply_record_patch(db: Session, kind: str, row, req: RecordPatch) -> dict:
    """Áp hậu kiểm lên row — KHÔNG audit/commit (caller lo) để ghép được vào transaction
    lớn hơn (POST /actions dùng chung — giao việc + cập nhật task là MỘT nghiệp vụ).

    Giữ TRỌN bất biến của PATCH /records: validate trọn gói TRƯỚC khi setattr (422 thì row
    chưa bị đụng) · whitelist field theo kind · chặn null field bắt buộc · CR-027 re-resolve
    `deadline_at` khi `deadline_text` đổi. Trả {field: [old, new]}."""
    patch = req.model_dump(exclude_unset=True)
    invalid = sorted(set(patch) - _EDITABLE[kind])
    if invalid:
        raise HTTPException(422, f"{invalid} không sửa được trên {kind}"
                                 " (source_quote/state là bất biến; field xem RecordPatch)")
    # Field NOT NULL trong DB — cho set null là commit vỡ thành 500 (review 18/07)
    null_required = sorted(f for f, v in patch.items()
                           if v is None and f in {"title", "status", "type", "affected_work"})
    if null_required:
        raise HTTPException(422, f"{null_required} là field bắt buộc — không xóa trống được")

    changes = {}
    for field, value in patch.items():
        old = getattr(row, field)
        if old != value:
            setattr(row, field, value)
            changes[field] = [old, value]

    # CR-027: người sửa deadline_text → quy đổi LẠI deadline_at (field derived — không sync thì
    # rule chạy trên hạn CŨ sau khi hạn chữ đã đổi: R06 bắn oan/câm oan). Không tường minh → None.
    if "deadline_text" in changes and hasattr(row, "deadline_at"):
        src = db.get(SourceDocument, row.source_id) if row.source_id else None
        anchor = (src.created_at if src is not None and src.created_at is not None
                  else datetime.now(timezone.utc))
        new_at = resolve_deadline(row.deadline_text, anchor)
        if row.deadline_at != new_at:
            changes["deadline_at"] = [row.deadline_at, new_at]
            row.deadline_at = new_at

    # CR-032: người sửa tay là một lần "cập nhật" thật — bump last_update_at để R04 ("lâu
    # không cập nhật") tự lành sau khi người dùng đụng record. Không đưa vào `changes`/audit
    # diff (bookkeeping — audit row đã có created_at). ⚠ demo: đụng task seed R04 là card tắt.
    if changes and hasattr(row, "last_update_at"):
        row.last_update_at = datetime.now(timezone.utc)
    return changes


def _vn_day(dt: datetime):
    """Ngày VN của một mốc (mirror engine._vn_date): aware → +07; naive coi là giờ VN."""
    return (dt.astimezone(VN_TZ) if dt.tzinfo else dt.replace(tzinfo=VN_TZ)).date()


@router.post("/tasks", status_code=201)
def create_task(req: TaskCreate, db: Session = Depends(get_db)):
    """CR-032 — form "Tạo mới công việc": task NGƯỜI tạo, không qua AI extract.

    Khác đường AI: KHÔNG source_quote/source_id/embedding (CR-031 — nút bằng chứng FE tự
    disable, vector linking bỏ qua task này); vào THẲNG state='confirmed' + confirmed_at/by
    (người nhập là nguồn sự thật — không có bước draft để tự duyệt chính mình). Form không
    có field trạng thái → default 'todo'. deadline_text dd/mm/yyyy resolve neo now (không
    có source doc); text không ra ngày → 422 chứ không nuốt im (form hứa đó là date picker,
    nuốt im là task mất hạn và R06/R07 câm oan). end >= start so theo NGÀY VN, không giờ."""
    now = datetime.now(timezone.utc)
    deadline_at = resolve_deadline(req.deadline_text, now)
    if deadline_at is None:
        raise HTTPException(422, "Ngày kết thúc không đọc được — cần ngày tường minh dd/mm/yyyy")
    if _vn_day(deadline_at) < _vn_day(req.start_at):
        raise HTTPException(422, "Ngày kết thúc phải sau ngày bắt đầu")

    row = Task(title=req.title, description=req.description, status="todo",
               owner=req.owner, team=req.team, start_at=req.start_at,
               deadline_text=req.deadline_text, deadline_at=deadline_at,
               source_quote=None, source_id=None,
               state="confirmed", confirmed_at=now, confirmed_by=req.author or "human",
               last_update_at=now)
    db.add(row)
    db.flush()
    db.add(AuditLog(event="task_created_manual", entity_type="task", entity_id=row.id,
                    actor=req.author,
                    detail=json.dumps({"title": req.title, "owner": req.owner,
                                       "by": req.author or "human"}, default=str)))
    db.commit()

    db.expire_all()  # read-back: trả state ĐÃ LƯU từ DB (nguyên tắc mọi route ghi ở đây)
    row = db.get(Task, row.id)
    if row is None:
        raise HTTPException(500, "task chưa lưu được — kiểm tra DB")
    return {"id": row.id, "kind": "tasks",
            "record": {f: getattr(row, f) for f in sorted(_EDITABLE["tasks"])}}


@router.patch("/records/{kind}/{record_id}")
def update_record(kind: str, record_id: uuid.UUID, req: RecordPatch,
                  db: Session = Depends(get_db)):
    model, row = _get_or_404(db, kind, record_id)
    changes = apply_record_patch(db, kind, row, req)

    if changes:  # idempotent: patch không đổi gì thì KHÔNG ghi thêm audit row
        db.add(AuditLog(event="record_updated", detail=json.dumps(
            {"kind": kind, "id": record_id, "by": "human", "changes": changes}, default=str)))
    db.commit()

    db.expire_all()  # read-back
    row = db.get(model, record_id)
    return {"id": row.id, "kind": kind, "updated": sorted(changes),
            "record": {f: getattr(row, f) for f in sorted(_EDITABLE[kind])}}


class RefineRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20000)   # trần rộng như ExtractRequest
    actor: str | None = None                               # ai gửi refine (logging attribution)


def _refine_patch(result, kind: str) -> RecordPatch | None:
    """Lấy item extract ĐẦU của đúng kind → RecordPatch (chỉ field _REFINABLE, non-empty).
    None nếu tin nhắn không trích được item nào cho kind đó (→ 422, không đụng record)."""
    items = {"tasks": result.tasks, "blockers": result.blockers,
             "decisions": result.decisions}[kind]
    if not items:
        return None
    item = items[0]
    data = {f: getattr(item, f) for f in _REFINABLE[kind]
            if getattr(item, f, None) not in (None, "")}
    return RecordPatch(**data)


@router.post("/records/{kind}/{record_id}/refine")
def refine_record(kind: str, record_id: uuid.UUID, req: RefineRequest,
                  db: Session = Depends(get_db)):
    """CHAT REFINE (v0): tin nhắn tinh chỉnh → CẬP NHẬT record đích, KHÔNG đẻ record mới.
    Sửa đúng bug 'mỗi tin nhắn tạo 1 task mới'. Dùng lại extractor + apply_record_patch +
    read-back + audit — không đổi extraction contract.

    ⚠️ Giới hạn v0 (biết trước): dùng CHUNG extractor tạo-mới (không phải prompt-diff riêng)
    → có thể set field nó SUY RA mà bạn không nhắc tới. Mọi thay đổi audit 'record_refined' →
    xem/gỡ được qua PATCH/DELETE. Bản diff chính xác cần contract riêng (Đông/Phượng) — roadmap.
    """
    model, row = _get_or_404(db, kind, record_id)

    # Reuse ĐÚNG đường extract.py: budget timeout + fail-soft 503, KHÔNG stacktrace ra client.
    try:
        result, provider, request_id = llm_client.call_with_budget(
            llm_client.extract, llm_client.EXTRACT_TIMEOUT_S, req.message, actor=req.actor)
    except Exception as exc:  # noqa: BLE001 — mọi lỗi extract phải ra lời tử tế
        logger.exception("refine LLM fail (%s)", type(exc).__name__)
        db.add(AuditLog(event="refine_failed", detail=json.dumps(
            {"kind": kind, "id": record_id, "error": type(exc).__name__}, default=str)))
        db.commit()
        raise HTTPException(
            status_code=503,
            detail="Hệ thống đang bận hoặc gặp sự cố khi xử lý. Vui lòng thử lại sau ít phút.",
        ) from exc

    patch = _refine_patch(result, kind)
    if patch is None:
        raise HTTPException(422, f"Không trích được cập nhật cho {kind[:-1]} từ tin nhắn này.")

    changes = apply_record_patch(db, kind, row, patch)   # validate + re-resolve deadline_at
    if changes:  # idempotent: refine không đổi gì thì KHÔNG ghi audit
        db.add(AuditLog(event="record_refined", detail=json.dumps(
            {"kind": kind, "id": record_id, "by": "refine", "message": req.message[:500],
             "changes": changes, "provider": provider, "request_id": request_id}, default=str)))
    db.commit()

    db.expire_all()  # read-back: trả state ĐÃ LƯU, không phải giá trị vừa gán trong bộ nhớ
    row = db.get(model, record_id)
    return {"id": row.id, "kind": kind, "refined": sorted(changes),
            "record": {f: getattr(row, f) for f in sorted(_EDITABLE[kind])}}


@router.delete("/records/{kind}/{record_id}")
def delete_record(kind: str, record_id: uuid.UUID, db: Session = Depends(get_db)):
    model, row = _get_or_404(db, kind, record_id)
    title = row.title

    if model is Blocker:  # gỡ FK trước: action follow-up trỏ blocker này thì mồ côi có chủ đích
        for a in db.query(Action).filter(Action.linked_blocker_id == record_id).all():
            a.linked_blocker_id = None
    # Gỡ link blocker↔task trỏ record này (fix 18/07 tối: FK blocker_task_links chặn DELETE
    # → hậu kiểm CR-015 vỡ với record đã link). Link là THAM CHIẾU suy ra, không phải fact
    # nguồn — xóa theo record; audit record_deleted vẫn giữ vết.
    if model in (Blocker, Task):
        from ..models_linking import BlockerTaskLink
        col = BlockerTaskLink.blocker_id if model is Blocker else BlockerTaskLink.task_id
        db.query(BlockerTaskLink).filter(col == record_id).delete(synchronize_session=False)

    db.delete(row)
    db.add(AuditLog(event="record_deleted", detail=json.dumps(
        {"kind": kind, "id": record_id, "by": "human", "title": title}, default=str)))
    db.commit()

    db.expire_all()  # read-back: xóa phải THẬT SỰ đã xóa
    if db.get(model, record_id) is not None:
        raise HTTPException(500, "record vẫn còn sau khi xóa — kiểm tra DB")
    return {"deleted": record_id, "kind": kind, "title": title}


@router.post("/records/confirm")
def confirm_records(req: ConfirmRequest, db: Session = Depends(get_db)):
    requested = {"tasks": req.task_ids, "blockers": req.blocker_ids, "decisions": req.decision_ids}

    # 1. Flip CHỈ record đang draft. Record đã confirmed bị lọc ra ngay ở WHERE → replay là no-op.
    flipped: dict[str, list] = {"tasks": [], "blockers": [], "decisions": []}
    for key, ids in requested.items():
        if not ids:
            continue
        model = _MODELS[key]
        for row in db.query(model).filter(model.id.in_(ids), model.state == "draft").all():
            row.state = "confirmed"
            # docs/BA/01 §6 luật 1: ghi lại NGƯỜI bấm confirm (demo chưa có auth → 'human').
            # CHECK ck_*_confirm_coherent buộc confirmed_at NOT NULL khi state='confirmed'.
            row.confirmed_at = datetime.now(timezone.utc)
            row.confirmed_by = "human"
            flipped[key].append(row.id)

    flipped_now = sum(len(v) for v in flipped.values())

    # 2. Audit đi CÙNG transaction với việc flip, và CHỈ khi có thay đổi thật.
    if flipped_now:
        db.add(AuditLog(event="extraction_confirmed",
                        detail=json.dumps({"source_id": req.source_id, "confirmed": flipped}, default=str)))
    db.commit()

    # 3. Read-back: bỏ cache, đọc lại từ DB. WHERE state='confirmed' chạy ở DB nên đây là
    #    xác minh đã-lưu-thật, không phải đọc lại giá trị vừa gán trong bộ nhớ.
    db.expire_all()
    confirmed: dict[str, list] = {"tasks": [], "blockers": [], "decisions": []}
    for key, ids in requested.items():
        if not ids:
            continue
        model = _MODELS[key]
        confirmed[key] = [
            r.id for r in
            db.query(model).filter(model.id.in_(ids), model.state == "confirmed").all()
        ]

    return {"confirmed": confirmed, "confirmed_now": flipped_now}
