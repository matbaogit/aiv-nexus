"""DISP-28: embed_backfill điền vector cho task/blocker confirmed thiếu embedding.

Offline: KHÔNG gọi Gemini. Ca (a)(b) monkeypatch `embed_backfill._embed_or_none` trả stub
vector đúng dim; ca (c) monkeypatch `llm.embedding.embed_text` RAISE để test fail-soft THẬT.
Fixture `db` (conftest) — set TEST_DATABASE_URL=...@172.17.0.1:8102/nexus_test_backfill,
KHÔNG trỏ nexus.
"""
import os
import sys

_HERE = os.path.abspath(os.path.dirname(__file__))          # backend/tests
for _p in (os.path.dirname(_HERE), os.path.dirname(os.path.dirname(_HERE))):  # backend, repo-root
    if _p not in sys.path:
        sys.path.insert(0, _p)

from datetime import datetime, timezone  # noqa: E402

from app import embed_backfill  # noqa: E402
from app.models import EMBEDDING_DIM, Blocker, Task  # noqa: E402

_STUB_VEC = [0.021] * EMBEDDING_DIM  # non-zero, đúng dim 3072 để pgvector nhận


def _confirmed_task(db, title, embedding=None):
    t = Task(title=title, status="todo", source_quote=f"q {title}",
             state="confirmed", confirmed_at=datetime.now(timezone.utc),
             confirmed_by="system:auto", embedding=embedding)
    db.add(t)
    db.commit()
    return t


def _confirmed_blocker(db, title, embedding=None):
    b = Blocker(title=title, type="external_dependency", affected_work="Mở form",
                source_quote=f"q {title}", state="confirmed",
                confirmed_at=datetime.now(timezone.utc), confirmed_by="system:auto",
                embedding=embedding)
    db.add(b)
    db.commit()
    return b


def _draft_task(db, title):
    t = Task(title=title, status="todo", source_quote="q", state="draft")
    db.add(t)
    db.commit()
    return t


# (a) backfill điền embedding cho confirmed thiếu vector; draft KHÔNG bị đụng
def test_backfill_fills_confirmed_null_embeddings(db, monkeypatch):
    monkeypatch.setattr(embed_backfill, "_embed_or_none", lambda text: list(_STUB_VEC))
    t = _confirmed_task(db, "Mở form đăng ký")
    b = _confirmed_blocker(db, "Chờ poster final")
    draft = _draft_task(db, "Việc draft chưa confirm")

    stats = embed_backfill.backfill(db)

    db.expire_all()
    assert db.get(Task, t.id).embedding is not None
    assert db.get(Blocker, b.id).embedding is not None
    assert db.get(Task, draft.id).embedding is None      # chỉ confirmed, draft bỏ qua
    assert stats["tasks"]["filled"] == 1
    assert stats["blockers"]["filled"] == 1


# (b) chạy 2 lần idempotent — lần 2 không còn record NULL để đụng
def test_backfill_idempotent(db, monkeypatch):
    monkeypatch.setattr(embed_backfill, "_embed_or_none", lambda text: list(_STUB_VEC))
    _confirmed_task(db, "Mở form")
    _confirmed_blocker(db, "Chờ poster")

    embed_backfill.backfill(db)             # lần 1: điền
    stats2 = embed_backfill.backfill(db)    # lần 2: no-op

    assert stats2["tasks"]["seen"] == 0 and stats2["tasks"]["filled"] == 0
    assert stats2["blockers"]["seen"] == 0 and stats2["blockers"]["filled"] == 0
    # không nhân đôi record
    assert db.query(Task).count() == 1 and db.query(Blocker).count() == 1


# (c) embed lỗi → record đó giữ NULL, script KHÔNG crash, record khác vẫn điền
def test_backfill_embed_error_leaves_null_and_no_crash(db, monkeypatch):
    import llm.embedding

    def _boom(text, **kwargs):
        raise RuntimeError("gemini down / thiếu GEMINI_API_KEY")

    monkeypatch.setattr(llm.embedding, "embed_text", _boom)
    t = _confirmed_task(db, "Mở form")

    stats = embed_backfill.backfill(db)     # KHÔNG raise (fail-soft thật của _embed_or_none)

    db.expire_all()
    assert db.get(Task, t.id).embedding is None   # embed lỗi → giữ NULL, lần sau retry
    assert stats["tasks"]["seen"] == 1 and stats["tasks"]["filled"] == 0
