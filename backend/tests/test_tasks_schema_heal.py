"""Guard vá schema tasks CR-031 (owner: Lâm) — hậu quả bỏ alembic (CR-023): create_all
không ALTER bảng tồn tại → DB live còn bảng tasks bản CŨ (thiếu description/start_at,
source_quote NOT NULL) sẽ nổ UndefinedColumn khi form Tạo/Cập nhật công việc ghi cột mới.
Test tái tạo ĐÚNG bảng cũ (reverse-ALTER từ shape hiện hành) rồi kiểm guard vá additive.
KHÁC vụ notification_state: tasks là DATA THẬT — guard không được drop bảng/mất row.
"""
from datetime import datetime, timezone

from sqlalchemy import text

from app.models import Action, Task, ensure_actions_schema, ensure_tasks_schema
from app.rules.engine import evaluate

NOW = datetime(2026, 7, 18, 12, 0, tzinfo=timezone.utc)


def _regress_to_old_shape(engine):
    """Bảng mới (fixture create_all) → ALTER ngược về đúng shape trước CR-031."""
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE tasks DROP COLUMN description"))
        conn.execute(text("ALTER TABLE tasks DROP COLUMN start_at"))
        conn.execute(text("ALTER TABLE tasks ALTER COLUMN source_quote SET NOT NULL"))


def test_old_shape_healed_without_losing_rows(db):
    """Bảng cũ CÓ row AI thật → guard vá xong: cột mới ghi được, source_quote null được,
    row cũ còn NGUYÊN (khác notification_state — tasks không được phép drop)."""
    engine = db.get_bind()
    _regress_to_old_shape(engine)
    with engine.begin() as conn:   # row "AI" sẵn có trên DB cũ — INSERT theo shape cũ
        conn.execute(text(
            "INSERT INTO tasks (id, title, status, source_quote, state, last_update_at) "
            "VALUES (gen_random_uuid(), 'Task AI cũ', 'todo', 'trích dẫn gốc', 'draft', :now)"),
            {"now": NOW})

    ensure_tasks_schema(engine)

    db.add(Task(title="Task tạo tay", owner="Hà Nguyễn",
                description="Mô tả từ form", start_at=NOW, source_quote=None,
                state="confirmed", confirmed_at=NOW, confirmed_by="Hà Nguyễn"))
    db.commit()

    assert db.query(Task).count() == 2
    old = db.query(Task).filter_by(title="Task AI cũ").one()
    assert old.source_quote == "trích dẫn gốc" and old.description is None
    manual = db.query(Task).filter_by(title="Task tạo tay").one()
    assert manual.source_quote is None and manual.description == "Mô tả từ form"
    assert manual.start_at is not None


def test_correct_shape_is_noop_and_idempotent(db):
    """Schema đúng (fixture đã create_all bản mới) → gọi guard 2 lần: không nổ,
    không đụng data — ALTER additive phải idempotent thật."""
    engine = db.get_bind()
    db.add(Task(title="Đang có sẵn", source_quote="trích", state="draft"))
    db.commit()

    ensure_tasks_schema(engine)
    ensure_tasks_schema(engine)

    assert db.query(Task).count() == 1


def test_actions_old_shape_healed_keeps_rows(db):
    """CR-034: bảng actions cũ thiếu description → guard vá additive, row cũ còn nguyên,
    ghi description mới được. Idempotent (gọi 2 lần)."""
    engine = db.get_bind()
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE actions DROP COLUMN description"))
    db.add(Action(title="Action cũ", assignee="Lan", due_date_text="20/7"))
    # ORM biết cột description nhưng bảng chưa có → flush sẽ nổ; guard phải chạy TRƯỚC.
    db.rollback()

    ensure_actions_schema(engine)
    ensure_actions_schema(engine)

    db.add(Action(title="Action cũ", assignee="Lan", due_date_text="20/7"))
    db.add(Action(title="Follow-up mới", assignee="Hà", due_date_text="21/7",
                  description="Mô tả từ form Pulse"))
    db.commit()
    assert db.query(Action).count() == 2
    assert db.query(Action).filter_by(title="Follow-up mới").one().description is not None


def test_engine_accepts_manual_task_without_quote(db):
    """Task tạo tay (source_quote=None) đi qua R01–R07 không nổ — card mang quote None,
    FE fail-soft sẵn (nút 'Xem bằng chứng' disable khi thiếu trích dẫn)."""
    db.add(Task(title="Task tạo tay quá hạn", owner="Hà Nguyễn", source_quote=None,
                state="confirmed", confirmed_at=NOW, confirmed_by="Hà Nguyễn",
                deadline_at=datetime(2026, 7, 10, tzinfo=timezone.utc)))
    db.commit()

    cards = evaluate(db.query(Task).all(), [], now=NOW)

    assert any(c.item_kind == "task" and "R07" in c.rules for c in cards)  # quá hạn → high
    assert all(c.source_quote is None for c in cards if c.item_kind == "task")
