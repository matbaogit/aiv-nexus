"""GET /api/v1/audit — đọc audit log (append-only; bằng chứng FPT gọi thật nằm ở event extraction_run)."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import AuditLog

router = APIRouter(tags=["audit"])


@router.get("/audit")
def list_audit(limit: int = Query(default=50, ge=1, le=200), db: Session = Depends(get_db)):
    # Sắp theo created_at, KHÔNG theo id — id là UUID random (CR-016), desc theo id là thứ tự lộn xộn.
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [{"id": r.id, "event": r.event, "detail": r.detail,
             "created_at": str(r.created_at)} for r in rows]
