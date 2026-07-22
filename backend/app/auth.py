"""Session demo cho API — CÙNG scheme với FE (frontend/src/lib/auth.ts, Nam build CR-018).

Vá gap 18/07 (Nam duyệt trưa 18/07): `/api/v1/*` public không auth — Traefik route thẳng
FastAPI, qua mặt middleware page của FE → người lạ curl được extract/DELETE (bẩn DB demo
+ đốt credit LLM). Chốt phương án tối thiểu: endpoint GHI (extract / records / actions)
đòi session; endpoint ĐỌC (healthz / pulse / search / audit) giữ public cho BGK xem nhanh.

Vẫn là DEMO GATE, không phải security boundary đầy đủ (MVP.md: auth/SSO/RBAC out-of-scope).

Token = HMAC-SHA256(DEMO_SESSION_SECRET, payload cố định) hex — PHẢI khớp từng byte với
auth.ts để một lần login (qua FE hoặc qua API) dùng được cả page lẫn API. Ai đổi
PAYLOAD/scheme thì đổi CẢ HAI nơi cùng lúc.
"""
import hashlib
import hmac

from fastapi import HTTPException, Request

from .config import DEMO_SESSION_SECRET

SESSION_COOKIE = "aiv_session"          # khớp auth.ts SESSION_COOKIE
_PAYLOAD = b"aiv-demo-session-v1"       # khớp auth.ts PAYLOAD


def session_token() -> str:
    return hmac.new(DEMO_SESSION_SECRET.encode(), _PAYLOAD, hashlib.sha256).hexdigest()


def verify_session(token: str | None) -> bool:
    return bool(token) and hmac.compare_digest(token.encode(), session_token().encode())


def require_session(request: Request) -> None:
    """Dependency chặn endpoint ghi: nhận session qua cookie (browser cùng origin gửi
    tự động) HOẶC `Authorization: Bearer <token>` (curl/acceptance không cần cookie jar).
    401 nổ TRƯỚC khi chạm DB/LLM — request lạ không tốn credit."""
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        header = request.headers.get("authorization", "")
        if header.lower().startswith("bearer "):
            token = header[7:].strip()
    if not verify_session(token):
        raise HTTPException(
            status_code=401,
            detail="Cần đăng nhập để thao tác ghi dữ liệu — POST /api/v1/auth/login "
                   "(credential demo trong README) rồi gửi kèm cookie hoặc "
                   "header Authorization: Bearer <token>.",
            headers={"WWW-Authenticate": "Bearer"},
        )
