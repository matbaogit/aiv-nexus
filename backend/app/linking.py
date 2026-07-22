"""Service linking/dedupe CR-015 §2/§3 (DISP-12v2, mảng Đông theo CR-018).

Phân tầng theo hợp đồng DISP-15 (llm/linking.py):
  - MỌI quyết định link/merge/dedupe nằm ở llm/linking.py (thuần, offline-test được).
  - File này CHỈ làm phần DB: ghi bản ghi, audit log, mention_trace, và ĐỌC LẠI
    sau mỗi ghi để kiểm postcondition (implement-readback-verification — command
    được nhận ≠ state đã đổi đúng).
  - Similarity là TÍN HIỆU (enforce-schema-evidence-gates): căn cứ truy vết là
    mention_trace/audit trỏ về record + field nguồn, không phải con số sim.

FAIL-SOFT (hợp đồng llm/embedding.py): ProcessingFailure/MissingCredentials từ
embedding → log + audit + trả kết quả "không link/không dedupe"; KHÔNG raise xuyên
qua flow gọi — record chính vẫn commit, link/dedupe để trống, retry sau (hậu kiểm).
ReadbackError thì NGƯỢC LẠI phải nổ: ghi rồi đọc lại không khớp là hỏng dữ liệu,
không được nuốt.
  ⚠️ Cập nhật hợp đồng CALLER 18/07 (Nam duyệt, commit 5c45eb9 — Đông review): tầng NÀY
  vẫn raise như cũ; nhưng extract.py giờ BẮT ReadbackError theo từng đơn vị — log ERROR +
  ghi `linking_errors` vào audit `extraction_confirmed` + record đó KHÔNG vào record_ids,
  xử lý tiếp đơn vị khác thay vì 500 cả request (chống partial-state/hụt audit UAT-10).
  "Không nuốt" giữ nguyên nghĩa: lỗi luôn thấy được trong log + audit, chỉ không sập API.

Transaction: mỗi hàm tự commit phần ghi của nó (link/merge/entity + audit chung
một commit) rồi mới readback — gọi SAU khi record chính đã commit xong.
"""
from __future__ import annotations

import json
import logging
import unicodedata
import uuid
from dataclasses import dataclass, field as dc_field
from typing import Any, Optional, Sequence

from sqlalchemy.orm import Session

from llm.adapter.errors import MissingCredentials, ProcessingFailure
from llm.config import Config
from llm.embedding import embed_text
from llm.linking import (
    decide_blocker_merge,
    decide_person_dedupe,
    match_affected_to_tasks,
    match_task_to_blockers,
    merge_affected_work,
    normalize_mention,
    split_affected_work,
)

from .models import AuditLog, Blocker
from .models_linking import BlockerTaskLink, Person, Team

logger = logging.getLogger(__name__)

# Lỗi embedding được phép fail-soft. Mọi exception khác (bug, DB) vẫn nổ bình thường.
_EMBED_FAILURES = (ProcessingFailure, MissingCredentials)
_ACTOR = "system:auto"  # CR-016: thao tác hệ thống ghi actor system:auto


class ReadbackError(RuntimeError):
    """Postcondition sau ghi không khớp khi đọc lại từ DB — fail-closed, không nuốt."""


@dataclass
class LinkResult:
    links: list[BlockerTaskLink] = dc_field(default_factory=list)
    failed: bool = False          # True = embedding lỗi, chưa link được — retry sau
    reason: Optional[str] = None


@dataclass
class DedupeResult:
    action: str                   # "merged" | "created"
    blocker: Blocker
    dedupe_failed: bool = False   # True = embedding lỗi → bỏ qua dedupe, tạo mới
    reason: Optional[str] = None


@dataclass
class ResolveResult:
    entity: Any                   # Person | Team
    created: bool
    dedupe_failed: bool = False


def _audit(db: Session, event: str, entity_type: str, entity_id: Optional[uuid.UUID], detail: dict) -> None:
    db.add(AuditLog(event=event, entity_type=entity_type, entity_id=entity_id,
                    actor=_ACTOR, detail=json.dumps(detail, ensure_ascii=False, default=str)))


def _as_plain_vector(vec: Any) -> Optional[list[float]]:
    """Vector cột pgvector trả numpy array — llm/linking check `if vec` sẽ nổ
    'truth value of an array is ambiguous'. Quy hết về list thường ở biên."""
    return None if vec is None else list(vec)


# ── CR-015 §2: link blocker ↔ task theo affected_work ─────────────────────────


def link_blocker_to_tasks(
    db: Session,
    blocker: Blocker,
    tasks_with_vectors: Sequence[tuple[Any, str, Any]],
    *,
    client=None,
    config: Config | None = None,
) -> LinkResult:
    """Match từng affected item của blocker với task (match_affected_to_tasks) và
    ghi BlockerTaskLink. Idempotent: cặp (blocker, task, item) đã có thì bỏ qua.

    tasks_with_vectors: (task_id, title, vector) — caller đưa task ứng viên
    (thường là task confirmed) kèm vector đã lưu ở cột embedding.
    """
    affected = split_affected_work(blocker.affected_work)
    tasks = [(tid, title, _as_plain_vector(vec)) for tid, title, vec in tasks_with_vectors]
    try:
        pairs = match_affected_to_tasks(affected, tasks, client=client, config=config)
    except _EMBED_FAILURES as exc:
        logger.warning("link_blocker_to_tasks fail-soft (blocker=%s): %s", blocker.id, exc)
        _audit(db, "blocker_task_link_failed", "blocker", blocker.id, {"reason": str(exc)})
        db.commit()
        return LinkResult(failed=True, reason=str(exc))

    existing = {
        (row.task_id, row.affected_item)
        for row in db.query(BlockerTaskLink).filter(BlockerTaskLink.blocker_id == blocker.id)
    }
    created: list[BlockerTaskLink] = []
    for item, task_id, sim in pairs:
        if (task_id, item) in existing:
            continue
        link = BlockerTaskLink(blocker_id=blocker.id, task_id=task_id,
                               similarity=float(sim), affected_item=item)
        db.add(link)
        created.append(link)
        _audit(db, "blocker_task_linked", "blocker_task_link", link.id,
               {"blocker_id": blocker.id, "task_id": task_id,
                "affected_item": item, "similarity": float(sim)})
    db.commit()

    # Readback: mọi cặp vừa quyết phải tồn tại trong DB với đúng task/item/sim.
    _verify_links_readback(db, blocker.id, [(t, i, float(s)) for i, t, s in pairs])
    return LinkResult(links=created)


def _verify_links_readback(
    db: Session, blocker_id: uuid.UUID, expected: list[tuple[uuid.UUID, str, float]]
) -> None:
    rows = (db.query(BlockerTaskLink).populate_existing()  # ép đọc DB, không lấy identity map
            .filter(BlockerTaskLink.blocker_id == blocker_id).all())
    got = {(row.task_id, row.affected_item): row.similarity for row in rows}
    for task_id, item, sim in expected:
        actual = got.get((task_id, item))
        if actual is None or abs(actual - sim) > 1e-6:
            raise ReadbackError(
                f"link readback blocker={blocker_id}: expected (task={task_id}, item={item!r}, "
                f"sim={sim}), got {actual!r}"
            )


# ── Chiều ngược (luồng demo Lead 18/07): task MỚI ↔ blocker ĐANG MỞ ──────────


def link_task_to_open_blockers(
    db: Session,
    task,
    open_blockers: Sequence[Blocker],
    *,
    client=None,
    config: Config | None = None,
) -> LinkResult:
    """Task mới bóc từ tin nhắn đối chiếu affected_work của blocker đang mở
    (state='confirmed' — cùng predicate dedupe) → ghi BlockerTaskLink chiều ngược.

    Idempotent như chiều xuôi: cặp (blocker, task, item) đã có thì bỏ qua (skip trước,
    UNIQUE uq_blocker_task_affected_item chặn sau). Task chưa có embedding → fail-soft.
    """
    task_vec = _as_plain_vector(task.embedding)
    if task_vec is None:
        return LinkResult(failed=True, reason="task embedding null (fail-soft lúc extract)")
    blocker_items = [(b.id, split_affected_work(b.affected_work)) for b in open_blockers]
    try:
        matches = match_task_to_blockers(task_vec, blocker_items, client=client, config=config)
    except _EMBED_FAILURES as exc:
        logger.warning("link_task_to_open_blockers fail-soft (task=%s): %s", task.id, exc)
        _audit(db, "blocker_task_link_failed", "task", task.id, {"reason": str(exc)})
        db.commit()
        return LinkResult(failed=True, reason=str(exc))

    existing = {
        (row.blocker_id, row.affected_item)
        for row in db.query(BlockerTaskLink).filter(BlockerTaskLink.task_id == task.id)
    }
    created: list[BlockerTaskLink] = []
    for blocker_id, item, sim in matches:
        if (blocker_id, item) in existing:
            continue
        link = BlockerTaskLink(blocker_id=blocker_id, task_id=task.id,
                               similarity=float(sim), affected_item=item)
        db.add(link)
        created.append(link)
        _audit(db, "blocker_task_linked", "blocker_task_link", link.id,
               {"blocker_id": blocker_id, "task_id": task.id, "affected_item": item,
                "similarity": float(sim), "direction": "task_to_blocker"})
    db.commit()

    # Readback theo task: mọi cặp vừa quyết phải tồn tại với đúng blocker/item/sim.
    rows = (db.query(BlockerTaskLink).populate_existing()
            .filter(BlockerTaskLink.task_id == task.id).all())
    got = {(row.blocker_id, row.affected_item): row.similarity for row in rows}
    for blocker_id, item, sim in matches:
        actual = got.get((blocker_id, item))
        if actual is None or abs(actual - float(sim)) > 1e-6:
            raise ReadbackError(
                f"link readback task={task.id}: expected (blocker={blocker_id}, item={item!r}, "
                f"sim={sim}), got {actual!r}"
            )
    return LinkResult(links=created)


# ── CR-015 §2 (chống trùng): gộp blocker mới vào blocker đã có ────────────────


def dedupe_or_create_blocker(
    db: Session,
    new_blocker_data: dict,
    candidates: Sequence[Blocker],
    *,
    client=None,
    config: Config | None = None,
) -> DedupeResult:
    """decide_blocker_merge quyết gộp hay không (sim ≥ ngưỡng VÀ cùng owner sau
    normalize); gộp thì merge_affected_work + audit "auto-merged" (trace record
    nguồn), không thì tạo Blocker mới từ new_blocker_data (kwargs cột Blocker).
    """
    dedupe_failed, reason = False, None
    try:
        target_id = decide_blocker_merge(
            {"title": new_blocker_data["title"],
             "dependency_owner_or_team": new_blocker_data.get("dependency_owner_or_team")},
            [{"id": c.id, "vector": _as_plain_vector(c.embedding),
              "dependency_owner_or_team": c.dependency_owner_or_team} for c in candidates],
            client=client, config=config,
        )
    except _EMBED_FAILURES as exc:
        logger.warning("dedupe_or_create_blocker fail-soft (title=%r): %s",
                       new_blocker_data.get("title"), exc)
        _audit(db, "blocker_dedupe_failed", "blocker", None,
               {"title": new_blocker_data.get("title"), "reason": str(exc)})
        target_id, dedupe_failed, reason = None, True, str(exc)

    if target_id is not None:
        target = next(c for c in candidates if c.id == target_id)
        merged = merge_affected_work(target.affected_work, new_blocker_data.get("affected_work", ""))
        target.affected_work = merged
        _audit(db, "blocker_auto_merged", "blocker", target.id,
               {"merged_title": new_blocker_data["title"],
                "source_id": new_blocker_data.get("source_id"),          # trace record nguồn (CR-015)
                "source_quote": new_blocker_data.get("source_quote"),
                "affected_work_after": merged})
        db.commit()
        readback = db.query(Blocker).populate_existing().filter(Blocker.id == target.id).one()
        got_items = set(split_affected_work(readback.affected_work))
        want_items = set(split_affected_work(merged))
        if got_items != want_items:
            raise ReadbackError(
                f"merge readback blocker={target.id}: expected items {sorted(want_items)}, "
                f"got {sorted(got_items)}"
            )
        return DedupeResult(action="merged", blocker=target)

    blocker = Blocker(**new_blocker_data)
    db.add(blocker)
    db.flush()  # lấy id cho audit trước commit
    _audit(db, "blocker_created", "blocker", blocker.id,
           {"via": "dedupe_failed" if dedupe_failed else "dedupe_no_match",
            "source_id": new_blocker_data.get("source_id")})
    db.commit()
    exists = db.query(Blocker).populate_existing().filter(Blocker.id == blocker.id).one_or_none()
    if exists is None or exists.affected_work != new_blocker_data.get("affected_work"):
        raise ReadbackError(f"create readback blocker={blocker.id}: bản ghi thiếu hoặc affected_work lệch")
    return DedupeResult(action="created", blocker=blocker, dedupe_failed=dedupe_failed, reason=reason)


# ── CR-015 §3: auto-create + dedupe Person/Team từ mention ────────────────────


def resolve_person(
    db: Session, mention: str, source_record_id: uuid.UUID, field: str,
    *, client=None, config: Config | None = None,
) -> ResolveResult:
    """Mention người ('chị Hà') → Person đã có (exact theo name_normalized rồi
    decide_person_dedupe) hoặc tạo mới. MỌI lần resolve đều nối mention_trace
    {record_id, field} — entity auto-created phải truy vết được mention nguồn."""
    return _resolve_entity(db, Person, "person", mention, source_record_id, field,
                           client=client, config=config)


def resolve_team(
    db: Session, mention: str, source_record_id: uuid.UUID, field: str,
    *, client=None, config: Config | None = None,
) -> ResolveResult:
    """Như resolve_person cho Team — normalize/dedupe dùng chung decide_person_dedupe
    (logic tên gần giống áp cho cả hai, CR-015 §3)."""
    return _resolve_entity(db, Team, "team", mention, source_record_id, field,
                           client=client, config=config)


def _resolve_entity(
    db: Session, model, kind: str, mention: str, source_record_id: uuid.UUID, field: str,
    *, client=None, config: Config | None = None,
) -> ResolveResult:
    normalized = normalize_mention(mention)
    trace_entry = {"record_id": str(source_record_id), "field": field}

    entity = db.query(model).filter(model.name_normalized == normalized).first()
    dedupe_failed = False
    if entity is None:
        existing = [(e.id, e.name, _as_plain_vector(e.embedding)) for e in db.query(model).all()]
        try:
            match_id = decide_person_dedupe(mention, existing, client=client, config=config)
        except _EMBED_FAILURES as exc:
            logger.warning("%s dedupe fail-soft (mention=%r): %s", kind, mention, exc)
            _audit(db, f"{kind}_dedupe_failed", kind, None,
                   {"mention": mention, "reason": str(exc), **trace_entry})
            match_id, dedupe_failed = None, True
        if match_id is not None:
            entity = db.get(model, match_id)

    if entity is not None:
        if trace_entry not in entity.mention_trace:  # idempotent: cùng record+field không nhân đôi trace
            entity.mention_trace = entity.mention_trace + [trace_entry]  # gán list MỚI — JSONB không track mutation
        db.commit()
        # Entity CÓ SẴN (exact hoặc dedupe-match): name_normalized của nó được phép khác
        # normalized của mention mới ("Design" match entity 'team Design') — chỉ verify trace.
        _verify_entity_readback(db, model, entity.id, None, trace_entry)
        return ResolveResult(entity=entity, created=False, dedupe_failed=dedupe_failed)

    embedding = None
    try:
        embedding = embed_text(normalized, client=client, config=config)
    except _EMBED_FAILURES as exc:  # entity vẫn tạo (trace là căn cứ), vector để null retry sau
        logger.warning("%s embedding fail-soft (mention=%r): %s", kind, mention, exc)
        dedupe_failed = True
    entity = model(name=unicodedata.normalize("NFC", mention).strip(), name_normalized=normalized,
                   embedding=embedding, mention_trace=[trace_entry])
    db.add(entity)
    db.flush()
    _audit(db, f"{kind}_auto_created", kind, entity.id,
           {"mention": mention, "embedding_ok": embedding is not None, **trace_entry})
    db.commit()
    _verify_entity_readback(db, model, entity.id, normalized, trace_entry)
    return ResolveResult(entity=entity, created=True, dedupe_failed=dedupe_failed)


def _verify_entity_readback(
    db: Session, model, entity_id: uuid.UUID, normalized: Optional[str], trace_entry: dict
) -> None:
    """normalized=None → entity match sẵn từ trước, chỉ verify trace (tên nó là của mention
    GỐC tạo ra nó, không phải mention hiện tại — fix 18/07 sau ReadbackError oan trên live)."""
    row = db.query(model).populate_existing().filter(model.id == entity_id).one_or_none()
    if row is None:
        raise ReadbackError(f"{model.__tablename__} readback: {entity_id} không tồn tại sau commit")
    if normalized is not None and row.name_normalized != normalized:
        raise ReadbackError(
            f"{model.__tablename__} readback {entity_id}: name_normalized "
            f"expected {normalized!r}, got {row.name_normalized!r}"
        )
    if trace_entry not in (row.mention_trace or []):
        raise ReadbackError(
            f"{model.__tablename__} readback {entity_id}: mention_trace thiếu {trace_entry!r}, "
            f"got {row.mention_trace!r}"
        )
