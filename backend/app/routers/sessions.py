"""GET /sessions + /sessions/export — lịch sử phiên theo NGƯỜI ĐANG ĐĂNG NHẬP (v0).

ADDITIVE: endpoint MỚI, không đụng flow demo/auth/extraction contract. Đòi session (đây là
dữ liệu của người dùng → không để public như pulse/search). Nguồn = audit_log (đã persist).

?save=1 (export): ghi JSON ra đĩa để "lưu lịch sử theo user".
⚠️ Bền qua redeploy cần Docker volume mount cho SESSIONS_DIR (compose = Nam). Chưa mount →
   file ephemeral trong container; audit_log trong Postgres MỚI là nguồn bền. (Handoff Nam:
   thêm 1 volume vào api service nếu muốn giữ file qua reset/redeploy.)
"""
import json
import os
from pathlib import Path

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import require_session
from ..config import DEMO_LOGIN_EMAIL
from ..db import get_db
from ..models import AuditLog
from ..sessions import group_sessions

router = APIRouter(tags=["sessions"])

SESSIONS_DIR = Path(os.getenv("SESSIONS_DIR", "/app/data/sessions"))


def current_user() -> str:
    """User đang đăng nhập. v0: 1 tài khoản demo dùng chung → DEMO_LOGIN_EMAIL.
    Roadmap: đọc user id từ token per-user — SỬA ĐÚNG HÀM NÀY, phần còn lại giữ nguyên."""
    return DEMO_LOGIN_EMAIL


def _load(db: Session, user: str) -> list[dict]:
    rows = db.query(AuditLog).order_by(AuditLog.created_at.asc()).all()
    return group_sessions(rows, user)


@router.get("/sessions", dependencies=[Depends(require_session)])
def list_sessions(db: Session = Depends(get_db)):
    """Tóm tắt các phiên của người đang đăng nhập (không kèm chi tiết event cho gọn)."""
    user = current_user()
    sess = _load(db, user)
    return {"user": user, "count": len(sess),
            "sessions": [{k: v for k, v in s.items() if k != "events"} for s in sess]}


@router.get("/sessions/export", dependencies=[Depends(require_session)])
def export_sessions(save: bool = Query(default=False), db: Session = Depends(get_db)):
    """JSON đầy đủ (kèm event) lịch sử phiên của người đang đăng nhập. save=1 → ghi file."""
    user = current_user()
    sess = _load(db, user)
    payload = {"user": user, "exported_sessions": len(sess), "sessions": sess}
    saved_to = None
    if save:
        try:
            d = SESSIONS_DIR / user.replace("/", "_").replace("@", "_at_")
            d.mkdir(parents=True, exist_ok=True)
            fp = d / "history.json"
            fp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            saved_to = str(fp)
        except OSError as exc:  # ghi file fail KHÔNG được vỡ export (fail-soft)
            saved_to = f"error: {type(exc).__name__}"
    return {**payload, "saved_to": saved_to}
