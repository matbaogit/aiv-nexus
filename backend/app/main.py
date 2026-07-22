import logging
import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import CORS_ORIGINS
from .db import Base, engine
from . import models_linking  # noqa: F401 — CR-015/DISP-12v2: đăng ký persons/teams/blocker_task_links vào metadata TRƯỚC create_all
from .models import (
    ensure_actions_schema,
    ensure_immutability_triggers,
    ensure_notification_state_schema,
    ensure_source_embedding_schema,
    ensure_tasks_schema,
    ensure_vector_extension,
    ensure_vector_indexes,
)
from .routers import actions, audit, auth, blockers, extract, notifications, pulse, records, repository, search, sessions

logger = logging.getLogger(__name__)

app = FastAPI(title="AIV Nexus API", version="0.1.0")
app.add_middleware(
    CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"]
)


async def unhandled_error(request, exc):
    """500 tử tế (review 18/07 — DoD 'không stacktrace trên UI'): traceback đầy đủ chỉ vào
    log server; client nhận JSON tiếng Việt một câu. HTTPException giữ handler mặc định."""
    logger.exception("unhandled %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(status_code=500,
                        content={"detail": "Hệ thống gặp lỗi ngoài dự kiến. Vui lòng thử lại."})


app.add_exception_handler(Exception, unhandled_error)

API = "/api/v1"  # base path canonical — FE gọi cùng origin qua Traefik: /api/v1/...
for r in (auth, extract, records, pulse, search, actions, audit, repository, notifications, sessions, blockers):
    app.include_router(r.router, prefix=API)


@app.on_event("startup")
def init_db() -> None:
    # retry chờ Postgres healthy (compose depends_on chỉ lo thứ tự)
    for attempt in range(30):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            break
        except Exception:
            time.sleep(1)
    ensure_vector_extension(engine)   # pgvector: extension phải có TRƯỚC create_all (cột embedding)
    ensure_notification_state_schema(engine)  # CR-025: bảng bản cũ thiếu level → drop TRƯỚC create_all (vụ 500 live 18/07)
    Base.metadata.create_all(engine)  # skeleton: create_all; schema freeze sau 4 artefact BA
    ensure_tasks_schema(engine)       # CR-031 [lam→duc]: vá cột form công việc trên DB cũ (create_all không ALTER, additive không drop)
    ensure_actions_schema(engine)     # CR-034 [lam→duc]: cột description cho form "Tạo việc cần làm" (Pulse)
    ensure_source_embedding_schema(engine)  # [duydong→duc] 18/07: cột embedding cho hybrid kho dữ liệu (additive, DB cũ không mất data)
    ensure_vector_indexes(engine)     # HNSW halfvec index sau khi bảng đã tồn tại
    ensure_immutability_triggers(engine)  # chốt chặn DB: source_documents + audit_log cấm UPDATE/DELETE (đề xuất Lâm 18/07)


@app.get(f"{API}/healthz")
def healthz():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return {"status": "ok" if db_ok else "degraded", "db": db_ok}
