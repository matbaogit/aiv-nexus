"""POST /api/v1/auth/login|logout — session demo cho client gọi API trực tiếp.

FE đã có /auth/* riêng (Next route handler — Nam build đêm 18/07, KHÔNG đụng). Hai nơi
phát ra CÙNG MỘT token (app/auth.py khớp scheme auth.ts) nên login ở đâu cũng dùng được
cả page lẫn API. Router này để API tự phục vụ: BGK / acceptance pack / make smoke curl
thẳng không phải mượn cookie từ FE. Credential demo CỐ Ý công khai cho BGK (.env.example).
"""
import hmac

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel

from ..auth import SESSION_COOKIE, session_token
from ..config import DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD, ENVIRONMENT

router = APIRouter(tags=["auth"])


class LoginRequest(BaseModel):
    email: str
    password: str


def _eq(a: str, b: str) -> bool:
    # encode trước khi so — compare_digest nhận str chỉ khi thuần ASCII, input lạ
    # có dấu mà so str là TypeError → 500
    return hmac.compare_digest(a.encode(), b.encode())


@router.post("/auth/login")
def login(req: LoginRequest, response: Response):
    if not (_eq(req.email, DEMO_LOGIN_EMAIL) and _eq(req.password, DEMO_LOGIN_PASSWORD)):
        # khớp nguyên văn wording FE (frontend/src/app/auth/login/route.ts)
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu chưa đúng.")
    token = session_token()
    response.set_cookie(
        SESSION_COOKIE, token,
        httponly=True, samesite="lax", secure=ENVIRONMENT != "dev",
        path="/", max_age=60 * 60 * 48,  # 48h — khớp FE, hết hackathon là hết hạn
    )
    # token trả cả trong body cho flow Bearer (curl 1 bước, không cần cookie jar)
    return {"ok": True, "token": token}


@router.post("/auth/logout")
def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}
