"""Guard tự-lành schema notification_state (owner: Lâm) — hậu quả bỏ alembic (CR-023):
create_all không ALTER bảng tồn tại → bảng bản CŨ (PK id đơn, thiếu level) làm route 500
UndefinedColumn trên live 18/07. Test tái tạo ĐÚNG bảng cũ rồi kiểm guard drop + dựng lại.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import text

from app.db import Base
from app.models import NotificationState, ensure_notification_state_schema

NOW = datetime(2026, 7, 18, 12, 0, tzinfo=timezone.utc)

OLD_SHAPE_DDL = (
    "CREATE TABLE notification_state ("
    "  id uuid NOT NULL PRIMARY KEY,"
    "  item_kind varchar(12) NOT NULL,"
    "  first_seen_at timestamptz NOT NULL,"
    "  read boolean NOT NULL,"
    "  read_at timestamptz)"
)


def _recreate_old_shape(engine):
    with engine.begin() as conn:
        conn.execute(text("DROP TABLE IF EXISTS notification_state"))
        conn.execute(text(OLD_SHAPE_DDL))


def test_old_shape_dropped_and_recreated(db):
    """Bảng cũ thiếu level → guard drop; create_all dựng lại; INSERT có level chạy được."""
    engine = db.get_bind()
    _recreate_old_shape(engine)

    ensure_notification_state_schema(engine)
    Base.metadata.create_all(engine)          # đúng trình tự main.py/seed.py

    db.execute(text(
        "INSERT INTO notification_state (id, level, item_kind, first_seen_at, read) "
        "VALUES (:id, 'high', 'task', :seen, false) ON CONFLICT (id, level) DO NOTHING"),
        {"id": str(uuid.uuid4()), "seen": NOW})
    db.commit()                                # bản cũ sẽ nổ UndefinedColumn ngay đây
    assert db.query(NotificationState).count() == 1


def test_old_shape_with_rows_still_healed(db):
    """Bảng cũ CÓ dữ liệu (env lạ nào đó) → vẫn drop — state là dữ liệu dẫn xuất, mất
    read-flag chấp nhận; đổi lại route sống. Guard không được chùn tay vì count>0."""
    engine = db.get_bind()
    _recreate_old_shape(engine)
    with engine.begin() as conn:
        conn.execute(text(
            "INSERT INTO notification_state (id, item_kind, first_seen_at, read) "
            "VALUES (:id, 'task', :seen, true)"), {"id": str(uuid.uuid4()), "seen": NOW})

    ensure_notification_state_schema(engine)
    Base.metadata.create_all(engine)

    assert db.query(NotificationState).count() == 0   # bảng mới sạch, đúng shape


def test_correct_shape_is_noop(db):
    """Schema đúng (fixture đã create_all bản mới) → guard KHÔNG đụng gì: row đang có
    phải sống sót — không được drop nhầm bảng tốt."""
    engine = db.get_bind()
    db.add(NotificationState(id=uuid.uuid4(), level="high", item_kind="task",
                             first_seen_at=NOW))
    db.commit()

    ensure_notification_state_schema(engine)

    assert db.query(NotificationState).count() == 1   # còn nguyên — no-op thật


def test_missing_table_is_noop(db):
    """Bảng chưa tồn tại (DB mới tinh) → no-op, không nổ."""
    engine = db.get_bind()
    with engine.begin() as conn:
        conn.execute(text("DROP TABLE IF EXISTS notification_state"))

    ensure_notification_state_schema(engine)          # không exception
    Base.metadata.create_all(engine)                  # trả lại schema cho fixture dọn dẹp
