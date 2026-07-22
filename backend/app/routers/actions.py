"""POST /api/v1/actions — follow-up action có owner + deadline (DoD BTC), audit cùng transaction.

18/07 chiều (additive): nhận thêm `linked_task_id` + `task_patch` — giao việc từ TASK card và
cập nhật chính task đó (owner/status/deadline_text…) trong CÙNG MỘT transaction: cùng đậu cùng
rớt, không còn cảnh action tạo xong mà PATCH task rớt giữa chừng. task_patch đi qua ĐÚNG
`apply_record_patch` của hậu kiểm (whitelist field, chặn null bắt buộc, CR-027 re-resolve
deadline) — không nới bất biến nào. FE cũ không gửi 2 field mới → chạy y như cũ.
"""
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import require_session
from ..db import get_db
from ..models import Action, AuditLog, Task
from ..schemas import ActionCreate
from .records import apply_record_patch

router = APIRouter(tags=["actions"])

_TASK_READBACK_FIELDS = ("title", "status", "owner", "team", "deadline_text",
                         "description", "start_at")  # CR-032: 2 field form công việc


# demo gate 18/07: chỉ POST (ghi) đòi session — GET /actions giữ public như pulse/audit
@router.post("/actions", dependencies=[Depends(require_session)])
def create_action(req: ActionCreate, db: Session = Depends(get_db)):
    # Validate + áp task_patch TRƯỚC khi tạo action (validate-trọn-gói: 422 thì session sạch,
    # KHÔNG có action mồ côi lẫn task sửa nửa chừng — apply_record_patch tự bảo đảm điều đó).
    if req.task_patch is not None and req.linked_task_id is None:
        raise HTTPException(422, "task_patch cần linked_task_id — không biết cập nhật task nào")

    task = None
    if req.linked_task_id is not None:
        task = db.get(Task, req.linked_task_id)
        if task is None:
            raise HTTPException(404, f"task {req.linked_task_id} không tồn tại")

    task_changes: dict = {}
    if task is not None and req.task_patch is not None:
        task_changes = apply_record_patch(db, "tasks", task, req.task_patch)
        if task_changes:
            db.add(AuditLog(event="record_updated", detail=json.dumps(
                {"kind": "tasks", "id": task.id, "by": "human", "via": "action",
                 "changes": task_changes}, default=str)))

    a = Action(title=req.title, description=req.description, assignee=req.assignee,
               due_date_text=req.due_date_text, linked_blocker_id=req.linked_blocker_id)
    db.add(a)
    db.flush()
    # FEAT-05 biên: audit mang NGƯỜI GIAO (author) — assignee là người nhận, thiếu author thì
    # vết "ai giao việc này" đứt (DoD minh bạch). FE chưa gửi → null, không vỡ.
    # linked_task_id chỉ ghi audit (bảng actions không có cột — không đổi schema trước freeze).
    db.add(AuditLog(event="action_created", detail=json.dumps(
        {"action_id": a.id, "author": req.author, "assignee": a.assignee,
         "due": a.due_date_text, "linked_blocker_id": a.linked_blocker_id,
         "linked_task_id": req.linked_task_id}, default=str)))
    db.commit()

    # Read-back phần task đã sửa (nguyên tắc records.py: không claim khi chưa đọc lại từ DB)
    resp: dict = {"id": a.id, "linked_task_id": req.linked_task_id,
                  "task_updated": sorted(task_changes)}
    if task_changes:
        db.expire_all()
        task = db.get(Task, req.linked_task_id)
        resp["task"] = {f: getattr(task, f) for f in _TASK_READBACK_FIELDS}
    return resp


@router.get("/actions")
def list_actions(db: Session = Depends(get_db)):
    return [{"id": a.id, "title": a.title, "description": a.description,  # CR-034
             "assignee": a.assignee, "due_date_text": a.due_date_text,
             "linked_blocker_id": a.linked_blocker_id}
            for a in db.query(Action).order_by(Action.created_at.desc()).all()]  # id là UUID random — sort theo id là lộn xộn
