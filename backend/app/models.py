"""Schema v2 (UUID) — AIV Nexus. Entity theo MVP.md §BA-P0.1 + artefact BA docs/BA/01..04 (đã Nam duyệt).

Khác v1 (Integer PK):
  - PK/FK: Integer -> UUID (Uuid generic, default sinh phía Python -> không cần pgcrypto, test SQLite chạy).
  - Thêm cột (đánh dấu # NEW): content_hash, ingested_at, seed_key, confirmed_at/by, audit provider/request_id...
  - Thêm CHECK constraint cho enum + confirm-coherence (v1 để trống, chỉ validate ở pydantic).

BẤT BIẾN giữ nguyên (docs/BA/01 §6, CR-011):
  - source_documents immutable (không UPDATE/DELETE — enforce ở app/trigger, xem ghi chú cuối file).
  - fact AI (task/blocker/decision) BẮT BUỘC source_quote — enforce ở extraction contract (pydantic
    schemas.py vẫn đòi str). CR-031: task NGƯỜI tạo tay (form "Tạo công việc") không có trích dẫn
    -> cột tasks.source_quote nullable; blocker/decision giữ NOT NULL.
  - state draft|confirmed; AI chỉ tạo draft; chỉ người bấm -> confirmed.
  - affected_work = 1..n việc nối bằng "; " (CR-012) — KHÔNG tách bảng, KHÔNG join table.
  - audit_log append-only.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column
from pgvector.sqlalchemy import Vector

from .db import Base

# CR-015: pgvector link blocker↔task + dedupe Person/Team. Chiều = output model embedding Đông chọn.
# ⚠ 3072 > 2000 -> KHÔNG tạo được index hnsw/ivfflat (giới hạn pgvector). Demo ~50 dòng: exact search,
#   không cần index. Muốn index: giảm chiều (dimensions=1536) hoặc halfvec. Postgres cần: CREATE EXTENSION vector.
EMBEDDING_DIM = 3072

SOURCE_TYPES = "status_update|meeting_note|volunteer_briefing"
TASK_STATUS = "todo|in_progress|blocked|done"
BLOCKER_TYPES = "external_dependency|approval|resource_access|capacity|partial"
RECORD_STATE = "draft|confirmed"


def now() -> datetime:
    return datetime.now(timezone.utc)


class SourceDocument(Base):
    """Update/biên bản họp GỐC — bất biến. R04 và quy đổi deadline neo vào created_at (docs/BA/03 §5)."""
    __tablename__ = "source_documents"
    __table_args__ = (
        CheckConstraint("type IN ('status_update','meeting_note','volunteer_briefing')", name="ck_source_type"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    type: Mapped[str] = mapped_column(String(32), default="status_update")  # SOURCE_TYPES
    content: Mapped[str] = mapped_column(Text)
    content_hash: Mapped[str | None] = mapped_column(String(64), unique=True)   # NEW: SHA-256(content) -> seed idempotent, chặn paste trùng
    author: Mapped[str | None] = mapped_column(String(120))
    team: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)   # NGÀY TRONG NGUỒN (không phải ngày INSERT)
    ingested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)  # NEW: ngày nạp vào DB
    # 18/07 (hybrid kho dữ liệu): embedding của CONTENT để Memory Search tra CẢ raw source
    # (info có trong update nhưng không thành record — vd "xin nghỉ khám răng"). Nullable/
    # fail-soft: seed+backfill điền, search bỏ vector khi thiếu. [duydong→lam] additive.
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (
        CheckConstraint("status IN ('todo','in_progress','blocked','done')", name="ck_task_status"),
        CheckConstraint("state IN ('draft','confirmed')", name="ck_task_state"),
        CheckConstraint(
            "(state='draft' AND confirmed_at IS NULL) OR (state='confirmed' AND confirmed_at IS NOT NULL)",
            name="ck_task_confirm_coherent",
        ),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    seed_key: Mapped[str | None] = mapped_column(String(80), unique=True)   # NEW: khóa tự nhiên cho seed idempotent
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)   # NEW CR-031: mô tả từ form Tạo/Cập nhật công việc — người nhập, AI không trích
    status: Mapped[str] = mapped_column(String(20), default="todo")  # TASK_STATUS
    owner: Mapped[str | None] = mapped_column(String(120))
    team: Mapped[str | None] = mapped_column(String(120))
    start_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))           # NEW CR-031: ngày bắt đầu (form); hạn vẫn = deadline_at
    deadline_text: Mapped[str | None] = mapped_column(String(120))                       # nguyên văn: "thứ Năm"
    deadline_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))        # backend quy đổi, neo source.created_at
    source_quote: Mapped[str | None] = mapped_column(Text)  # CR-031 nullable: task tạo tay không có trích dẫn; đường AI vẫn bắt buộc (pydantic)
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("source_documents.id"))
    state: Mapped[str] = mapped_column(String(12), default="draft")  # RECORD_STATE
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))       # NEW: lúc người bấm Confirm
    confirmed_by: Mapped[str | None] = mapped_column(String(120))                        # NEW: ai bấm (docs/BA/01 §6 luật 1)
    last_update_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)  # R04 đếm theo cột này — seed PHẢI set lùi >3 ngày
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))  # NEW CR-015: sinh runtime lúc extract/commit — link blocker↔task (không phải seed)


class Blocker(Base):
    __tablename__ = "blockers"
    __table_args__ = (
        CheckConstraint(
            "type IN ('external_dependency','approval','resource_access','capacity','partial')",
            name="ck_blocker_type",
        ),
        CheckConstraint("state IN ('draft','confirmed')", name="ck_blocker_state"),
        CheckConstraint(
            "(state='draft' AND confirmed_at IS NULL) OR (state='confirmed' AND confirmed_at IS NOT NULL)",
            name="ck_blocker_confirm_coherent",
        ),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    seed_key: Mapped[str | None] = mapped_column(String(80), unique=True)   # NEW
    title: Mapped[str] = mapped_column(String(300))
    type: Mapped[str] = mapped_column(String(32))  # BLOCKER_TYPES
    affected_work: Mapped[str] = mapped_column(Text)  # 1..n việc nối bằng "; " (CR-012) — R02 đếm theo dấu ";"
    dependency_owner_or_team: Mapped[str | None] = mapped_column(String(120))
    deadline_text: Mapped[str | None] = mapped_column(String(120))
    deadline_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    suggested_action: Mapped[str | None] = mapped_column(Text)   # ĐỀ XUẤT, không phải fact — UI hiện tách
    source_quote: Mapped[str] = mapped_column(Text)
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("source_documents.id"))
    state: Mapped[str] = mapped_column(String(12), default="draft")
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # NEW
    confirmed_by: Mapped[str | None] = mapped_column(String(120))                   # NEW
    # CR-037 [lead→lam] 19/07 chiều: lifecycle tối thiểu — resolved_at IS NOT NULL nghĩa là
    # "đã giải quyết" (nút trên Pulse + seed được). Blocker resolved KHÔNG vào rule engine.
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resolved_by: Mapped[str | None] = mapped_column(String(120))
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))  # NEW CR-015: embedding của affected_work để match Task nó reference


class Decision(Base):
    __tablename__ = "decisions"
    __table_args__ = (
        CheckConstraint("state IN ('draft','confirmed')", name="ck_decision_state"),
        CheckConstraint(
            "(state='draft' AND confirmed_at IS NULL) OR (state='confirmed' AND confirmed_at IS NOT NULL)",
            name="ck_decision_confirm_coherent",
        ),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    seed_key: Mapped[str | None] = mapped_column(String(80), unique=True)   # NEW
    title: Mapped[str] = mapped_column(String(300))
    rationale: Mapped[str | None] = mapped_column(Text)          # null nếu source không nêu — CẤM tự nghĩ
    decided_by: Mapped[str | None] = mapped_column(String(120))  # lấy từ source, không suy (BA-D-011)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    source_quote: Mapped[str] = mapped_column(Text)
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("source_documents.id"))
    state: Mapped[str] = mapped_column(String(12), default="draft")
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))  # NEW
    confirmed_by: Mapped[str | None] = mapped_column(String(120))                   # NEW


class Action(Base):
    """Follow-up do NGƯỜI tạo — KHÔNG bắt buộc source_quote (docs/BA/01 §1)."""
    __tablename__ = "actions"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)   # NEW CR-034: mô tả từ form "Tạo việc cần làm" (Pulse, mockup BA)
    assignee: Mapped[str] = mapped_column(String(120))
    due_date_text: Mapped[str] = mapped_column(String(120))
    linked_blocker_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("blockers.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    created_by: Mapped[str | None] = mapped_column(String(120))   # NEW: người tạo action


class AuditLog(Base):
    """Append-only — không UPDATE/DELETE."""
    __tablename__ = "audit_log"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    event: Mapped[str] = mapped_column(String(64))  # source_created|extraction_run|extraction_confirmed|action_created|search_answered|demo_reset
    entity_type: Mapped[str | None] = mapped_column(String(32))       # NEW: task|blocker|decision|source|action
    entity_id: Mapped[uuid.UUID | None] = mapped_column(Uuid)         # NEW: id bản ghi liên quan
    actor: Mapped[str | None] = mapped_column(String(120))            # NEW: người/hệ thống gây ra event
    provider: Mapped[str | None] = mapped_column(String(32))          # NEW: fpt|openrouter|gemini|cache — DoD BTC
    request_id: Mapped[str | None] = mapped_column(String(120))       # NEW: request-id nhà cung cấp — DoD BTC
    is_cache_hit: Mapped[bool | None] = mapped_column(Boolean)        # NEW: call thật hay lấy cache
    detail: Mapped[str] = mapped_column(Text, default="")             # JSON string chi tiết
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ExtractionRun(Base):
    """OPTIONAL (nice-to-have) — trace mỗi lần gọi LLM để re-play/kiểm chứng. DoD tối thiểu chỉ cần provider/request_id
    trong audit_log ở trên; bảng này để lưu raw_response + latency nếu muốn observability đầy đủ. Bỏ được nếu gấp."""
    __tablename__ = "extraction_runs"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    source_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("source_documents.id"))
    provider: Mapped[str] = mapped_column(String(32))
    model: Mapped[str | None] = mapped_column(String(120))
    prompt_version: Mapped[str | None] = mapped_column(String(64))
    request_id: Mapped[str | None] = mapped_column(String(120))
    latency_ms: Mapped[int | None] = mapped_column(Integer)
    is_cache_hit: Mapped[bool] = mapped_column(Boolean, default=False)
    raw_response: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class NotificationState(Base):
    """CR-025 notifications — persist first-hit + read cho risk card (card là projection
    tính lại mỗi request từ evaluate(), không có id bền → phải neo vào item).

    Hợp đồng 3 bên (CHỐT 18/07 chiều — Đông/Đức: "level đổi thì re-notify"):
      - PK = (id, level): id = item_id của card (UUID task/blocker, caller đưa — KHÔNG
        default), level = mức lúc thấy. Item leo thang watch→at_risk→high → MỖI level
        một row mới (unread) = re-notify. Cùng (item, level) lặp lại (hạ rồi leo lại
        đúng mức cũ) → row cũ còn đó, KHÔNG re-notify — first_seen_at bất biến.
      - Upsert (route Đức): INSERT ... ON CONFLICT (id, level) DO NOTHING;
        read update riêng, set read_at cùng lúc (CHECK ck_notif_read_coherent ép).
      - KHÔNG FK: id trỏ task HOẶC blocker (polymorphic — cùng pattern AuditLog.entity_id);
        item bị xóa → state mồ côi VÔ HẠI, projection candidates (Đông) quyết hiển thị.
      - level CHECK đủ 3 mức engine (candidates hiện chỉ chiếu high+at_risk — đó là
        business rule của projection, không phải bất biến DB; watch vào sau không đổi schema).
      - KHÔNG seed — sinh runtime khi card xuất hiện lần đầu.
    """
    __tablename__ = "notification_state"
    __table_args__ = (
        CheckConstraint("item_kind IN ('task','blocker')", name="ck_notif_kind"),
        CheckConstraint("level IN ('watch','at_risk','high')", name="ck_notif_level"),
        CheckConstraint(
            "(read = false AND read_at IS NULL) OR (read = true AND read_at IS NOT NULL)",
            name="ck_notif_read_coherent",
        ),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)  # = item_id, caller đưa — cố ý KHÔNG default
    level: Mapped[str] = mapped_column(String(12), primary_key=True)  # PK ghép: re-notify theo từng mức
    item_kind: Mapped[str] = mapped_column(String(12))
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


def ensure_notification_state_schema(engine) -> None:
    """Vá landmine không-alembic (CR-023 bỏ migration): bảng notification_state bản CŨ
    (PK id đơn, CHƯA có cột level — trước chốt re-notify 18/07) có thể còn nằm trên DB
    đã chạy code cũ; create_all KHÔNG ALTER bảng tồn tại → INSERT cột level nổ
    UndefinedColumn 500 (đã dính trên live 18/07). Tự lành: bảng tồn tại mà THIẾU cột
    level → DROP để create_all (gọi ngay sau) dựng lại đúng shape.

    An toàn: state là dữ liệu DẪN XUẤT (first-hit + read, không phải nguồn sự thật) —
    mất read-flag chấp nhận được, và bản cũ chưa từng ghi nổi row nào (route mới INSERT
    có level là nổ ngay). Gọi TRƯỚC create_all. Postgres-only; schema đúng → no-op."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        exists = conn.execute(text(
            "SELECT 1 FROM information_schema.tables WHERE table_name='notification_state'"
        )).first()
        if not exists:
            return
        has_level = conn.execute(text(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_name='notification_state' AND column_name='level'"
        )).first()
        if not has_level:
            n = conn.execute(text("SELECT count(*) FROM notification_state")).scalar()
            conn.execute(text("DROP TABLE notification_state"))
            print(f"notification_state: schema cũ (thiếu level, {n} rows) — drop để create_all dựng lại")


def ensure_tasks_schema(engine) -> None:
    """Vá additive không-alembic (CR-031 — form Tạo/Cập nhật công việc): bảng tasks bản CŨ
    trên DB đã chạy THIẾU description/start_at và source_quote còn NOT NULL; create_all
    KHÔNG ALTER bảng tồn tại → INSERT/PATCH cột mới sẽ nổ UndefinedColumn (đúng kịch bản
    notification_state 18/07). Khác vụ đó: tasks là DATA THẬT — KHÔNG drop, chỉ
    ADD COLUMN IF NOT EXISTS + DROP NOT NULL (đều idempotent, giữ nguyên row).

    Gọi SAU create_all ở main.py/seed.py: DB mới bảng vừa dựng đúng shape → toàn no-op,
    khỏi check tồn tại. Postgres-only; test PG thật (conftest) dựng từ model nên đúng sẵn."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS description text"))
        conn.execute(text("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS start_at timestamptz"))
        conn.execute(text("ALTER TABLE tasks ALTER COLUMN source_quote DROP NOT NULL"))


def ensure_actions_schema(engine) -> None:
    """Vá additive không-alembic (CR-034 — form "Tạo việc cần làm" ở Pulse có ô Mô tả):
    bảng actions bản CŨ thiếu cột description; create_all KHÔNG ALTER bảng tồn tại.
    Cùng nguyên tắc ensure_tasks_schema: actions là DATA THẬT — không drop, chỉ
    ADD COLUMN IF NOT EXISTS (idempotent). Gọi SAU create_all ở main.py/seed.py."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE actions ADD COLUMN IF NOT EXISTS description text"))


def ensure_source_embedding_schema(engine) -> None:
    """Vá additive không-alembic (18/07 — hybrid kho dữ liệu): source_documents bản CŨ trên DB
    đã chạy THIẾU cột embedding; create_all KHÔNG ALTER bảng tồn tại → vector-search source nổ
    UndefinedColumn. source là DATA THẬT bất biến — KHÔNG drop, chỉ ADD COLUMN IF NOT EXISTS
    (idempotent, giữ nguyên row). Điền vector bằng app.embed_backfill sau (fail-soft None nếu
    thiếu key). Cần ensure_vector_extension TRƯỚC (type vector). DB mới create_all đúng shape →
    no-op. Gọi SAU create_all ở main.py/seed.py. Postgres-only."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text(
            f"ALTER TABLE source_documents ADD COLUMN IF NOT EXISTS embedding vector({EMBEDDING_DIM})"))


def ensure_vector_extension(engine) -> None:
    """Postgres-only: bật pgvector TRƯỚC create_all (cột 'vector' cần type mới tạo được bảng).
    No-op trên SQLite (test). Cần image có pgvector: pgvector/pgvector:pg16 — postgres:16-alpine KHÔNG có.
    """
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))


def ensure_immutability_triggers(engine) -> None:
    """Postgres-only, gọi SAU create_all: chặn UPDATE/DELETE ở TẦNG DB cho source_documents
    (bất biến — docs/BA/01 §6) và audit_log (append-only). Trước giờ chỉ enforce tầng app
    (không expose route sửa/xóa) — trigger là chốt chặn cuối, lỡ ai viết code sửa nhầm thì
    DB từ chối thay vì lặng lẽ mất bằng chứng. No-op trên SQLite. Idempotent (OR REPLACE).

    Route hậu kiểm (records.py PATCH/DELETE) chỉ đụng tasks/blockers/decisions — KHÔNG bị chặn.
    """
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text(
            "CREATE OR REPLACE FUNCTION reject_mutation() RETURNS trigger AS $$ "
            "BEGIN RAISE EXCEPTION '% is immutable: % rejected', TG_TABLE_NAME, TG_OP; END; "
            "$$ LANGUAGE plpgsql"
        ))
        for table in ("source_documents", "audit_log"):
            conn.execute(text(
                f"CREATE OR REPLACE TRIGGER trg_{table}_immutable "
                f"BEFORE UPDATE OR DELETE ON {table} "
                f"FOR EACH ROW EXECUTE FUNCTION reject_mutation()"
            ))


def ensure_vector_indexes(engine) -> None:
    """Postgres-only, gọi SAU create_all (bảng phải tồn tại). No-op trên SQLite.

    EMBEDDING_DIM=3072 > 2000 -> KHÔNG index thẳng 'vector' được
    (ERROR: column cannot have more than 2000 dimensions for hnsw index — đã test pgvector 0.8.5).
    Index đúng: HNSW trên cast halfvec. Query PHẢI dùng CÙNG cast để trúng index:
        ORDER BY embedding::halfvec(3072) <=> :q::halfvec(3072) LIMIT k
    Idempotent (IF NOT EXISTS).
    """
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        for table in ("tasks", "blockers"):
            conn.execute(text(
                f"CREATE INDEX IF NOT EXISTS ix_{table}_embedding ON {table} "
                f"USING hnsw ((embedding::halfvec({EMBEDDING_DIM})) halfvec_cosine_ops)"
            ))


# ── Ghi chú cho backend ────────────────────────────────────────────────────────
# 1. Bất biến source_documents / audit_log: SQLAlchemy không tự chặn UPDATE/DELETE.
#    Cách v1 đang làm: enforce ở tầng app (không expose route sửa/xóa). Muốn chặt hơn ->
#    thêm trigger Postgres BEFORE UPDATE OR DELETE ... RAISE EXCEPTION (chỉ chạy trên PG, không phải SQLite test).
# 2. content_hash: điền lúc INSERT source (hashlib.sha256(content.encode()).hexdigest()) — seed loader + route /extract.
# 3. deadline_at: KHÔNG do AI trả. Backend quy đổi deadline_text -> ngày, neo source.created_at, điền lúc confirm (docs/BA/03 §5).
# 4. R04 dùng last_update_at: seed BẮT BUỘC set lùi >3 ngày cho >=1 task, nếu không R04 câm (docs/BA/03 §6).
# 5. evaluate() phải nhận now=<mốc demo cố định 18/07/2026>, không để now() trần, nếu không R03/R06/R07 lệch ngày chấm.
# 6. pgvector: gọi ensure_vector_extension(engine) TRƯỚC create_all, ensure_vector_indexes(engine) SAU — main.py + seed.py.
# 7. Cột CR-031 (description/start_at, source_quote nullable): DB cũ vá bằng ensure_tasks_schema(engine)
#    SAU create_all — main.py + seed.py. Task tạo tay: state='confirmed' ngay + confirmed_at/by (CHECK coherence đòi).
