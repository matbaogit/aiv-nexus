"""Demo gate /api/v1 (vá gap auth 18/07 — Nam duyệt): endpoint GHI đòi session,
endpoint ĐỌC giữ public; login/logout API phát CÙNG token với FE auth.ts.

Chạy offline không cần Postgres (như test_stability.py):
  PYTHONPATH=backend:. backend/.venv/bin/python -m pytest backend/tests/test_auth.py --noconftest -q

Lưu ý an toàn: KHÔNG test happy-path ghi trên app thật ở đây — chạy trong container
(DATABASE_URL=nexus) mà gửi kèm session hợp lệ là ghi thật vào DB demo. Happy-path
qua guard test bằng sub-app + route giả (không DB).
"""
import hashlib
import hmac
import uuid

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app import auth as app_auth
from app import config
from app.auth import SESSION_COOKIE, require_session, session_token
from app.main import app

# KHÔNG dùng context manager → không chạy startup (khỏi cần DB); request tới route
# guarded bị 401 TRƯỚC khi dependency get_db chạy nên cũng không chạm DB.
client = TestClient(app, raise_server_exceptions=False)


# --- token khớp scheme FE ----------------------------------------------------


def test_token_khop_vector_scheme_fe(monkeypatch):
    """Vector cố định sinh từ scheme auth.ts: HMAC-SHA256(secret, "aiv-demo-session-v1") hex.
    Đổi payload/thuật toán phía Python là lệch FE → test này đỏ."""
    monkeypatch.setattr(app_auth, "DEMO_SESSION_SECRET", "test-secret")
    assert session_token() == "441fd3f46d78ed1b26617c2b6422bb6f6560d214669efe8b4c942c2c333d57a3"


def test_token_dung_secret_tu_config():
    expected = hmac.new(config.DEMO_SESSION_SECRET.encode(), b"aiv-demo-session-v1",
                        hashlib.sha256).hexdigest()
    assert session_token() == expected


# --- login / logout ----------------------------------------------------------


def test_login_dung_credential_tra_cookie_va_token():
    r = client.post("/api/v1/auth/login",
                    json={"email": config.DEMO_LOGIN_EMAIL,
                          "password": config.DEMO_LOGIN_PASSWORD})
    assert r.status_code == 200
    assert r.json() == {"ok": True, "token": session_token()}
    set_cookie = r.headers.get("set-cookie", "")
    assert SESSION_COOKIE in set_cookie and "HttpOnly" in set_cookie and "Path=/" in set_cookie
    client.cookies.clear()  # không để jar dây sang test khác


def test_login_sai_401_khong_set_cookie():
    r = client.post("/api/v1/auth/login", json={"email": "ai-do@x.vn", "password": "sai"})
    assert r.status_code == 401
    assert "set-cookie" not in r.headers


def test_login_email_co_dau_khong_500():
    """compare_digest so str non-ASCII là TypeError — phải encode trước, trả 401 tử tế."""
    r = client.post("/api/v1/auth/login", json={"email": "đứa-nào-đó@x.vn", "password": "x"})
    assert r.status_code == 401


def test_logout_xoa_cookie():
    r = client.post("/api/v1/auth/logout")
    assert r.status_code == 200 and r.json() == {"ok": True}
    set_cookie = r.headers.get("set-cookie", "")
    assert SESSION_COOKIE in set_cookie  # cookie rỗng + hết hạn ngay


# --- guard: endpoint ghi chặn khi không session ------------------------------

_WRITE_CALLS = [
    ("POST", "/api/v1/extract", {"content": "x"}),
    ("POST", "/api/v1/records/confirm", {"record_ids": []}),
    ("PATCH", f"/api/v1/records/tasks/{uuid.uuid4()}", {"title": "x"}),
    ("DELETE", f"/api/v1/records/tasks/{uuid.uuid4()}", None),
    ("POST", "/api/v1/actions", {"title": "x", "assignee": "x", "due_date_text": "x"}),
    ("POST", "/api/v1/tasks", {"title": "x", "owner": "x"}),  # CR-032: form tạo công việc — ghi, phải gate
]


@pytest.mark.parametrize("method,path,body", _WRITE_CALLS)
def test_endpoint_ghi_401_khi_khong_session(method, path, body):
    r = client.request(method, path, json=body)
    assert r.status_code == 401, f"{method} {path} phải 401, nhận {r.status_code}"
    assert r.headers.get("www-authenticate") == "Bearer"


@pytest.mark.parametrize("method,path,body", _WRITE_CALLS)
def test_endpoint_ghi_401_khi_token_sai(method, path, body):
    r = client.request(method, path, json=body, cookies={SESSION_COOKIE: "gia-mao"})
    assert r.status_code == 401


def test_endpoint_doc_khong_bi_guard():
    """Đọc giữ public theo phương án chốt — không được dính 401 (offline có thể 500
    vì thiếu DB, miễn KHÔNG phải 401 là guard không phủ nhầm)."""
    for method, path in [("GET", "/api/v1/pulse"), ("GET", "/api/v1/actions"),
                         ("GET", "/api/v1/audit"), ("POST", "/api/v1/search")]:
        r = client.request(method, path, json={"question": "x"} if method == "POST" else None)
        assert r.status_code != 401, f"{method} {path} không được đòi session"


# --- happy-path qua guard (sub-app, không DB) --------------------------------


def _guarded_client() -> TestClient:
    sub = FastAPI()

    @sub.post("/guarded", dependencies=[Depends(require_session)])
    def guarded():
        return {"ok": True}

    return TestClient(sub)


def test_session_hop_le_qua_guard_bang_cookie():
    c = _guarded_client()
    assert c.post("/guarded", cookies={SESSION_COOKIE: session_token()}).status_code == 200


def test_session_hop_le_qua_guard_bang_bearer():
    c = _guarded_client()
    r = c.post("/guarded", headers={"Authorization": f"Bearer {session_token()}"})
    assert r.status_code == 200


def test_bearer_sai_khong_qua_guard():
    c = _guarded_client()
    assert c.post("/guarded", headers={"Authorization": "Bearer sai-token"}).status_code == 401
