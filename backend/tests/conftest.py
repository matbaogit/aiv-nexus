"""Fixture DB dùng CHUNG — Postgres thật (pgvector), KHÔNG còn SQLite.

Lý do bỏ SQLite: dự án chạy Postgres 16 + pgvector; SQLite không có type `vector`, không thực thi
CHECK constraint như PG, nên test SQLite cho tín hiệu SAI. Test phải chạy trên cùng engine với runtime.

⚠ AN TOÀN (fix đêm 18/07 sau cảnh báo của Đông): fixture này drop_all/create_all MỖI test.
- Default trỏ DB **nexus_test** (tự tạo nếu chưa có) — KHÔNG BAO GIỜ là `nexus` (DB demo).
- Guard cứng: URL có dbname `nexus` → fail ngay, kể cả khi ai đó export TEST_DATABASE_URL tay.
  (Chạy `docker compose exec api pytest` giờ an toàn: đánh vào nexus_test cùng server, không đụng seed demo.)

Chạy chuẩn: `bash backend/scripts/test_pg.sh` (dựng pgvector riêng + pytest trong container cùng network).
"""
import os

import pytest
from sqlalchemy import create_engine, make_url, text

from app import models  # noqa: F401 — đăng ký bảng vào Base.metadata
from app import models_linking  # noqa: F401 — bảng linking (DISP-12) PHẢI vào metadata, nếu không
# drop_all bỏ sót blocker_task_links (FK → blockers) → chạy selective test là DependentObjectsStillExist
from app.db import Base
from app.models import ensure_vector_extension, ensure_vector_indexes

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL", "postgresql+psycopg://nexus:nexus@db:5432/nexus_test"
)

_url = make_url(TEST_DATABASE_URL)
if _url.database == "nexus":
    raise RuntimeError(
        "TEST_DATABASE_URL đang trỏ dbname 'nexus' = DB DEMO — fixture drop_all sẽ XÓA SẠCH seed. "
        "Dùng DB test riêng (vd nexus_test) hoặc chạy qua backend/scripts/test_pg.sh."
    )


def _ensure_test_db_exists() -> None:
    """DB test chưa có → tạo (nối qua maintenance db `postgres` cùng server, AUTOCOMMIT)."""
    try:
        create_engine(TEST_DATABASE_URL).connect().close()
        return
    except Exception:
        pass
    admin = create_engine(_url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        conn.execute(text(f'CREATE DATABASE "{_url.database}"'))
    admin.dispose()


_ensure_test_db_exists()


@pytest.fixture
def db():
    """Schema sạch mỗi test: extension → drop_all → create_all → index. Rollback tự nhiên vì drop đầu mỗi test."""
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(TEST_DATABASE_URL)
    ensure_vector_extension(engine)   # phải có TRƯỚC create_all (cột vector)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    ensure_vector_indexes(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()
