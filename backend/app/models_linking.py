"""Person/Team/BlockerTaskLink (CR-015 §2/§3) — SOẠN RIÊNG CHỜ GHÉP.

Person/Team CHƯA ghép vào models.py vì models.py đang là WIP chưa chốt của Đức/Lâm
(CR-018: đêm 17→18/07 Đông chỉ ghi file MỚI) — sáng 18/07 Đức/Lâm commit xong WIP
thì ghép các class này vào models.py bằng DISP sau (import * từ đây hoặc move code).

Quy ước khớp models.py v2 (CR-016, Nam duyệt):
  - PK/FK UUID sinh phía Python (Uuid + default=uuid.uuid4, không cần pgcrypto).
  - embedding Vector(EMBEDDING_DIM) nullable — dùng chung EMBEDDING_DIM (3072) với
    tasks/blockers; 3072 > 2000 nên index phải đi đường halfvec (xem
    ensure_vector_indexes trong models.py — bảng này demo ~vài chục dòng, exact scan đủ).
  - mention_trace JSONB list [{record_id, field}] — CR-015 §3: entity auto-created
    BẮT BUỘC truy vết được về mention trong record nguồn (similarity chỉ là tín hiệu,
    trace mới là căn cứ). Ghi chú cho code ghi: gán list MỚI khi thêm entry
    (entity.mention_trace = entity.mention_trace + [entry]) — JSONB không track
    mutation in-place.
"""
import uuid
from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import DateTime, Float, ForeignKey, String, Text, UniqueConstraint, Uuid
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base
from .models import EMBEDDING_DIM, now


class Person(Base):
    """Người được mention trong record AI trích (owner, dependency_owner_or_team,
    decided_by, author…) — auto-create theo CR-015 §3, dedupe qua app/linking.py."""
    __tablename__ = "persons"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120))                       # nguyên văn mention đầu tiên (NFC)
    name_normalized: Mapped[str] = mapped_column(String(120), index=True)  # normalize_mention(): NFC + bỏ title xưng hô
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))  # null khi embedding fail-soft — retry sau
    mention_trace: Mapped[list] = mapped_column(JSONB, default=list)     # [{record_id, field}] — mọi mention đã resolve về entity này
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Team(Base):
    """Team được mention — cấu trúc y hệt Person (CR-015 §3 áp cho cả hai)."""
    __tablename__ = "teams"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120))
    name_normalized: Mapped[str] = mapped_column(String(120), index=True)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))
    mention_trace: Mapped[list] = mapped_column(JSONB, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class BlockerTaskLink(Base):
    """Link blocker↔task theo từng affected item (CR-015 §2). similarity là TÍN HIỆU
    lúc match; affected_item + record nguồn của blocker mới là căn cứ truy vết."""
    __tablename__ = "blocker_task_links"
    __table_args__ = (
        # Idempotent re-link: chạy lại linking không nhân đôi link (app/linking.py skip trước, constraint chặn sau)
        UniqueConstraint("blocker_id", "task_id", "affected_item", name="uq_blocker_task_affected_item"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    blocker_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("blockers.id"))
    task_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("tasks.id"))
    similarity: Mapped[float] = mapped_column(Float)
    affected_item: Mapped[str] = mapped_column(Text)  # phần tử affected_work (tách theo "; " — CR-012) đã match vào task
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
