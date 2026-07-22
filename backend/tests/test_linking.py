# DISP-12v2 — test service linking (backend/app/linking.py) trên Postgres pgvector THẬT,
# offline 100%: embedding qua DeterministicStubEmbedder, KHÔNG gọi LLM/HTTP live.
#
# TỰ MANG fixture DB (không dùng fixture `db` của tests/conftest.py — file đó đang là
# WIP untracked của Đức/Lâm, DISP-12v2 cấm phụ thuộc/sửa):
#   - TEST_DATABASE_URL nếu set (chạy trong container scripts/test_pg.sh) dùng nguyên;
#   - không set (chạy từ host) → tự tạo database RIÊNG `nexus_test_linking` trên server
#     pgvector của team (172.17.0.1:8102) — có guard chặn trỏ nhầm vào DB demo `nexus`.
import sys
from pathlib import Path

# llm/ nằm cạnh app/ trong container test (/srv) nhưng ở REPO ROOT khi chạy từ host
# (backend/../llm) — chèn đúng gốc chứa llm/ vào sys.path trước mọi import app/llm.
for _cand in Path(__file__).resolve().parents[1:3]:
    if (_cand / "llm").is_dir():
        if str(_cand) not in sys.path:
            sys.path.insert(0, str(_cand))
        break

import json
import os
import uuid

import psycopg
import pytest
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app import models_linking  # noqa: F401 — đăng ký persons/teams/blocker_task_links vào Base.metadata
from app.db import Base
from app.linking import (
    dedupe_or_create_blocker,
    link_blocker_to_tasks,
    resolve_person,
    resolve_team,
)
from app.models import (
    AuditLog,
    Blocker,
    SourceDocument,
    Task,
    ensure_vector_extension,
    ensure_vector_indexes,
)
from app.models_linking import BlockerTaskLink, Person, Team
from llm.config import ENV_VARS, load_config
from llm.embedding import DeterministicStubEmbedder

_HOST_FALLBACK = "postgresql+psycopg://nexus:nexus@172.17.0.1:8102/nexus_test_linking"
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", _HOST_FALLBACK)


class _BoomEmbedder:
    """Stub lỗi cho ca (e): mọi call embedding đều nổ → service phải fail-soft."""

    def embed(self, texts):
        raise RuntimeError("stub embedding down")


def _vec(stub: DeterministicStubEmbedder, text: str) -> list[float]:
    return stub.embed([text])[0]


def _ensure_test_database(url) -> None:
    """Tạo database test nếu chưa có (CREATE DATABASE không chạy được trong transaction
    → psycopg autocommit, nối qua db bảo trì `postgres` cùng server)."""
    admin = url.set(database="postgres", drivername="postgresql")
    try:
        with psycopg.connect(admin.render_as_string(hide_password=False),
                             autocommit=True, connect_timeout=5) as conn:
            exists = conn.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s", (url.database,)
            ).fetchone()
            if not exists:
                conn.execute(f'CREATE DATABASE "{url.database}"')
    except psycopg.OperationalError as exc:
        pytest.fail(
            f"Không nối được Postgres test {admin.host}:{admin.port} ({exc}) — "
            "set TEST_DATABASE_URL hoặc chạy backend/scripts/test_pg.sh"
        )


@pytest.fixture(scope="module")
def engine():
    url = make_url(TEST_DATABASE_URL)
    # Guard: fixture drop_all mỗi test — cấm trỏ vào DB demo `nexus` đang chạy chung (port 8102).
    if url.database == "nexus" and url.port == 8102:
        pytest.fail("TEST_DATABASE_URL trỏ vào DB demo dùng chung — đổi sang database test riêng")
    _ensure_test_database(url)
    engine = create_engine(TEST_DATABASE_URL)
    ensure_vector_extension(engine)  # phải có TRƯỚC create_all (cột vector)
    yield engine
    engine.dispose()


@pytest.fixture
def db(engine):
    """Schema sạch mỗi test (cùng nhịp conftest WIP: drop → create → index)."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    ensure_vector_indexes(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def cfg(monkeypatch, tmp_path):
    """Env sạch, cache OFF + log vào tmp — test không ghi file nào vào repo."""
    for var in ENV_VARS:
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("AI_CACHE", "off")
    monkeypatch.setenv("AI_CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setenv("AI_LOG_DIR", str(tmp_path / "logs"))
    return load_config()


def _mk_task(db, title: str) -> Task:
    task = Task(title=title, source_quote=f"trích: {title}")
    db.add(task)
    db.commit()
    return task


def _mk_blocker(db, **kwargs) -> Blocker:
    data = dict(title="Chờ phản hồi", type="approval", affected_work="Việc X",
                source_quote="trích nguyên văn") | kwargs
    blocker = Blocker(**data)
    db.add(blocker)
    db.commit()
    return blocker


def _events(db, event: str) -> list[AuditLog]:
    return db.query(AuditLog).filter(AuditLog.event == event).all()


# --- (a) link affected_work "A; B; C" với 3 task trùng tên ------------------------


def test_link_three_affected_items_to_matching_tasks(db, cfg):
    stub = DeterministicStubEmbedder()
    titles = ["Dựng sân khấu", "In tài liệu học viên", "Mở đăng ký"]
    tasks = [_mk_task(db, t) for t in titles]
    tasks_with_vectors = [(t.id, t.title, _vec(stub, t.title)) for t in tasks]
    blocker = _mk_blocker(db, affected_work="; ".join(titles))

    result = link_blocker_to_tasks(db, blocker, tasks_with_vectors, client=stub, config=cfg)

    assert not result.failed
    assert len(result.links) == 3
    rows = db.query(BlockerTaskLink).all()
    assert {(r.affected_item, r.task_id) for r in rows} == {(t.title, t.id) for t in tasks}
    assert all(r.similarity == pytest.approx(1.0) for r in rows)  # stub: cùng text → sim 1
    assert len(_events(db, "blocker_task_linked")) == 3

    # Idempotent: chạy lại không nhân đôi link
    again = link_blocker_to_tasks(db, blocker, tasks_with_vectors, client=stub, config=cfg)
    assert again.links == [] and db.query(BlockerTaskLink).count() == 3


# --- (b) blocker trùng nghĩa + cùng owner → auto-merge ----------------------------


def test_same_meaning_same_owner_auto_merges_no_new_record(db, cfg):
    stub = DeterministicStubEmbedder()
    existing = _mk_blocker(
        db, title="Chờ bảng giá gói tài trợ", type="external_dependency",
        dependency_owner_or_team="Kế toán",
        affected_work="Gửi proposal nhà tài trợ; Chốt booth",
        embedding=_vec(stub, "Chờ bảng giá gói tài trợ"),
    )
    src = SourceDocument(content="update: vẫn chờ bảng giá từ chị Kế toán")
    db.add(src)
    db.commit()
    new_data = dict(
        title="Chờ bảng giá gói tài trợ", type="external_dependency",
        dependency_owner_or_team="chị Kế toán",  # normalize về cùng owner "Kế toán"
        affected_work="Chốt booth; In backdrop",
        source_quote="vẫn chờ bảng giá từ chị Kế toán", source_id=src.id,
    )

    result = dedupe_or_create_blocker(db, new_data, [existing], client=stub, config=cfg)

    assert result.action == "merged" and result.blocker.id == existing.id
    assert db.query(Blocker).count() == 1  # không record mới
    readback = db.query(Blocker).populate_existing().filter(Blocker.id == existing.id).one()
    assert readback.affected_work == "Gửi proposal nhà tài trợ; Chốt booth; In backdrop"  # gộp đủ, dedupe "Chốt booth"
    merged_events = _events(db, "blocker_auto_merged")
    assert len(merged_events) == 1
    detail = json.loads(merged_events[0].detail)
    assert detail["source_id"] == str(src.id)  # audit trace về record nguồn


# --- (c) giống text nhưng khác owner → tạo mới, không merge -----------------------


def test_same_text_different_owner_creates_new(db, cfg):
    stub = DeterministicStubEmbedder()
    existing = _mk_blocker(
        db, title="Chờ duyệt ngân sách", dependency_owner_or_team="Đào tạo",
        affected_work="Thuê hội trường",
        embedding=_vec(stub, "Chờ duyệt ngân sách"),
    )
    new_data = dict(
        title="Chờ duyệt ngân sách", type="approval",
        dependency_owner_or_team="Kế toán",  # khác owner → hai chuyện khác nhau
        affected_work="In tài liệu", source_quote="chưa được duyệt ngân sách in",
    )

    result = dedupe_or_create_blocker(db, new_data, [existing], client=stub, config=cfg)

    assert result.action == "created" and not result.dedupe_failed
    assert db.query(Blocker).count() == 2
    unchanged = db.query(Blocker).populate_existing().filter(Blocker.id == existing.id).one()
    assert unchanged.affected_work == "Thuê hội trường"
    assert _events(db, "blocker_auto_merged") == []


# --- (d) "chị Hà" rồi "Hà" → 1 Person duy nhất, trace đủ 2 nguồn ------------------


def test_person_title_variant_resolves_to_single_person_with_both_traces(db, cfg):
    stub = DeterministicStubEmbedder()
    rid1, rid2 = uuid.uuid4(), uuid.uuid4()

    first = resolve_person(db, "chị Hà", rid1, "dependency_owner_or_team", client=stub, config=cfg)
    assert first.created
    calls_after_create = len(stub.calls)

    second = resolve_person(db, "Hà", rid2, "owner", client=stub, config=cfg)

    assert not second.created and second.entity.id == first.entity.id
    assert db.query(Person).count() == 1
    assert len(stub.calls) == calls_after_create  # exact theo name_normalized: 0 call embedding
    readback = db.query(Person).populate_existing().one()
    assert readback.name_normalized == "Hà"
    assert {"record_id": str(rid1), "field": "dependency_owner_or_team"} in readback.mention_trace
    assert {"record_id": str(rid2), "field": "owner"} in readback.mention_trace
    assert len(_events(db, "person_auto_created")) == 1


def test_team_auto_created_with_mention_trace(db, cfg):
    rid = uuid.uuid4()
    result = resolve_team(db, "Team Truyền thông", rid, "team", client=DeterministicStubEmbedder(), config=cfg)
    assert result.created
    readback = db.query(Team).populate_existing().one()
    assert readback.mention_trace == [{"record_id": str(rid), "field": "team"}]
    assert len(_events(db, "team_auto_created")) == 1


# --- (e) embedding nổ → fail-soft, không exception lọt ra, record chính nguyên ----


def test_embedding_failure_is_fail_soft_everywhere(db, cfg):
    stub = DeterministicStubEmbedder()
    boom = _BoomEmbedder()

    # e1: link — không exception, không link nào, blocker chính giữ nguyên
    task = _mk_task(db, "In tài liệu học viên")
    blocker = _mk_blocker(db, affected_work="In tài liệu học viên")
    result = link_blocker_to_tasks(
        db, blocker, [(task.id, task.title, _vec(stub, task.title))], client=boom, config=cfg
    )
    assert result.failed and result.links == []
    assert db.query(BlockerTaskLink).count() == 0
    intact = db.query(Blocker).populate_existing().filter(Blocker.id == blocker.id).one()
    assert intact.affected_work == "In tài liệu học viên"
    assert len(_events(db, "blocker_task_link_failed")) == 1

    # e2: dedupe — bỏ qua merge, vẫn tạo record mới (record commit, retry dedupe sau)
    candidate = _mk_blocker(
        db, title="Chờ duyệt ngân sách", dependency_owner_or_team="Kế toán",
        embedding=_vec(stub, "Chờ duyệt ngân sách"),
    )
    result2 = dedupe_or_create_blocker(
        db, dict(title="Đợi duyệt ngân sách", type="approval", affected_work="In backdrop",
                 source_quote="vẫn đợi duyệt", dependency_owner_or_team="Kế toán"),
        [candidate], client=boom, config=cfg,
    )
    assert result2.action == "created" and result2.dedupe_failed
    assert len(_events(db, "blocker_dedupe_failed")) == 1

    # e3: person — vẫn tạo (trace là căn cứ), embedding null để retry sau
    result3 = resolve_person(db, "anh Tùng", uuid.uuid4(), "owner", client=boom, config=cfg)
    assert result3.created and result3.dedupe_failed
    readback = db.query(Person).populate_existing().one()
    assert readback.embedding is None and len(readback.mention_trace) == 1


# --- (f) chiều NGƯỢC 18/07 tối: task MỚI ↔ blocker ĐANG MỞ ------------------------


def test_reverse_link_new_task_to_open_blocker(db, cfg):
    from app.linking import link_task_to_open_blockers

    stub = DeterministicStubEmbedder()
    blocker = _mk_blocker(db, title="Chờ poster final từ Design",
                          affected_work="Mở form đăng ký; Chạy truyền thông",
                          dependency_owner_or_team="Design")
    task = Task(title="Mở form đăng ký", source_quote="trích: mở form",
                embedding=_vec(stub, "Mở form đăng ký"))
    db.add(task)
    db.commit()

    result = link_task_to_open_blockers(db, task, [blocker], client=stub, config=cfg)
    assert not result.failed and len(result.links) == 1
    row = db.query(BlockerTaskLink).one()
    assert (row.blocker_id, row.task_id, row.affected_item) == (blocker.id, task.id, "Mở form đăng ký")
    assert row.similarity == pytest.approx(1.0)
    events = _events(db, "blocker_task_linked")
    assert len(events) == 1 and '"direction": "task_to_blocker"' in events[0].detail

    # Idempotent: chạy lại không nhân đôi
    again = link_task_to_open_blockers(db, task, [blocker], client=stub, config=cfg)
    assert again.links == [] and db.query(BlockerTaskLink).count() == 1


def test_reverse_link_no_match_and_null_embedding(db, cfg):
    from app.linking import link_task_to_open_blockers

    stub = DeterministicStubEmbedder()
    blocker = _mk_blocker(db, affected_work="Thuê âm thanh ánh sáng")

    # không khớp ngưỡng → không link
    task = Task(title="Viết bài blog recap", source_quote="trích",
                embedding=_vec(stub, "Viết bài blog recap"))
    db.add(task)
    db.commit()
    result = link_task_to_open_blockers(db, task, [blocker], client=stub, config=cfg)
    assert not result.failed and result.links == [] and db.query(BlockerTaskLink).count() == 0

    # task embedding null (embed fail-soft lúc extract) → failed, không nổ
    task2 = Task(title="Việc chưa có vector", source_quote="trích", embedding=None)
    db.add(task2)
    db.commit()
    result2 = link_task_to_open_blockers(db, task2, [blocker], client=stub, config=cfg)
    assert result2.failed and db.query(BlockerTaskLink).count() == 0


def test_reverse_link_embedding_down_fail_soft(db, cfg):
    from app.linking import link_task_to_open_blockers

    stub = DeterministicStubEmbedder()
    blocker = _mk_blocker(db, affected_work="In tài liệu học viên")
    task = Task(title="In tài liệu học viên", source_quote="trích",
                embedding=_vec(stub, "In tài liệu học viên"))
    db.add(task)
    db.commit()
    result = link_task_to_open_blockers(db, task, [blocker], client=_BoomEmbedder(), config=cfg)
    assert result.failed and db.query(BlockerTaskLink).count() == 0
    assert len(_events(db, "blocker_task_link_failed")) == 1


def test_reverse_after_forward_same_pair_no_duplicate(db, cfg):
    """Cặp đã link chiều xuôi (blocker mới cùng request) — chiều ngược phải skip."""
    from app.linking import link_task_to_open_blockers

    stub = DeterministicStubEmbedder()
    task = _mk_task(db, "Mở đăng ký")
    task.embedding = _vec(stub, "Mở đăng ký")
    db.commit()
    blocker = _mk_blocker(db, affected_work="Mở đăng ký")
    forward = link_blocker_to_tasks(db, blocker, [(task.id, task.title, task.embedding)],
                                    client=stub, config=cfg)
    assert len(forward.links) == 1
    reverse = link_task_to_open_blockers(db, task, [blocker], client=stub, config=cfg)
    assert reverse.links == [] and db.query(BlockerTaskLink).count() == 1


def test_delete_linked_task_and_blocker_clears_links(db, cfg):
    """Fix 18/07 tối: hậu kiểm DELETE record ĐÃ CÓ link không được vỡ FK
    (blocker_task_links xóa theo record — link là tham chiếu suy ra)."""
    stub = DeterministicStubEmbedder()
    task = _mk_task(db, "Mở đăng ký")
    task.embedding = _vec(stub, "Mở đăng ký")
    db.commit()
    blocker = _mk_blocker(db, affected_work="Mở đăng ký")
    link_blocker_to_tasks(db, blocker, [(task.id, task.title, task.embedding)],
                          client=stub, config=cfg)
    assert db.query(BlockerTaskLink).count() == 1

    # mô phỏng đúng thứ tự trong records.delete_record
    db.query(BlockerTaskLink).filter(BlockerTaskLink.task_id == task.id).delete(
        synchronize_session=False)
    db.delete(task)
    db.commit()
    assert db.query(BlockerTaskLink).count() == 0
    assert db.query(Task).count() == 0
