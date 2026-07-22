"""DISP-25: seed backfill embedding cho Task/Blocker/Person/Team → vector link chạy thật.

Offline 100%: KHÔNG gọi Gemini. Ca (a)(c) monkeypatch `seed._seed_embed` trả stub vector
đúng dim; ca (b) monkeypatch `llm.embedding.embed_text` RAISE để test fail-soft THẬT của
`_seed_embed` (nuốt lỗi → None, seed vẫn nạp). Dùng fixture `db` (conftest) — set
TEST_DATABASE_URL=...@172.17.0.1:8102/nexus_test_pulse, KHÔNG trỏ nexus.
"""
import os
import sys

_HERE = os.path.abspath(os.path.dirname(__file__))          # backend/tests
for _p in (os.path.dirname(_HERE), os.path.dirname(os.path.dirname(_HERE))):  # backend, repo-root
    if _p not in sys.path:
        sys.path.insert(0, _p)

import app.models_linking  # noqa: F401,E402 — đăng ký Person/Team vào Base.metadata cho create_all
from app import seed  # noqa: E402
from app.models import EMBEDDING_DIM, Blocker, Task  # noqa: E402
from app.models_linking import Person, Team  # noqa: E402
from app.seed import _seed_entities, _seed_facts  # noqa: E402

_STUB_VEC = [0.017] * EMBEDDING_DIM  # non-zero, đúng dim 3072 để pgvector nhận


def _stub_embed(text: str):
    return list(_STUB_VEC)


def _task_row(sk: str, title: str) -> dict:
    return {"seed_key": sk, "title": title, "status": "todo",
            "state": "confirmed", "confirmed_at": "T", "source_quote": f"q {title}"}


def _blocker_row(sk: str, title: str) -> dict:
    return {"seed_key": sk, "title": title, "type": "external_dependency",
            "affected_work": "Mở form đăng ký", "state": "confirmed",
            "confirmed_at": "T", "source_quote": f"q {title}"}


def _entities():
    return {"persons": [{"name": "Vy"}], "teams": [{"name": "Design"}]}


# (a) seed với stub → embedding non-null trên toàn bộ tasks/blockers/persons/teams
def test_seed_backfills_embedding_non_null(db, monkeypatch):
    monkeypatch.setattr(seed, "_seed_embed", _stub_embed)
    base = seed._base_date()

    _seed_facts(db, "tasks", Task, [_task_row("TK-1", "Mở form đăng ký")], base, {})
    _seed_facts(db, "blockers", Blocker, [_blocker_row("BK-1", "Chờ poster final")], base, {})
    _seed_entities(db, _entities())
    db.flush()

    for model in (Task, Blocker, Person, Team):
        total = db.query(model).count()
        non_null = db.query(model).filter(model.embedding.isnot(None)).count()
        assert total == 1, f"{model.__name__}: seed sai số lượng"
        assert non_null == total, f"{model.__name__}: embedding còn null sau backfill"


# (b) embed_text raise → _seed_embed fail-soft (None), seed VẪN chạy xong, không exception lọt
def test_seed_embed_fail_soft_keeps_seeding(db, monkeypatch):
    import llm.embedding

    def _boom(text, **kwargs):
        raise RuntimeError("gemini down / thiếu GEMINI_API_KEY")

    monkeypatch.setattr(llm.embedding, "embed_text", _boom)
    base = seed._base_date()

    # KHÔNG raise — helper thật nuốt lỗi
    _seed_facts(db, "tasks", Task, [_task_row("TK-9", "Mở form")], base, {})
    _seed_entities(db, {"persons": [{"name": "Lan"}]})
    db.flush()

    task = db.query(Task).one()
    assert task.embedding is None       # fail-soft → None
    person = db.query(Person).one()
    assert person.embedding is None
    # seed vẫn nạp đủ record (không cụt vì embed lỗi)
    assert db.query(Task).count() == 1 and db.query(Person).count() == 1


# (c) reseed idempotent: chạy 2 lần không nhân đôi record (seed_key + name_normalized)
def test_reseed_idempotent(db, monkeypatch):
    monkeypatch.setattr(seed, "_seed_embed", _stub_embed)
    base = seed._base_date()

    for _ in range(2):
        _seed_facts(db, "tasks", Task, [_task_row("TK-1", "Mở form đăng ký")], base, {})
        _seed_facts(db, "blockers", Blocker, [_blocker_row("BK-1", "Chờ poster")], base, {})
        _seed_entities(db, _entities())
        db.flush()

    assert db.query(Task).count() == 1
    assert db.query(Blocker).count() == 1
    assert db.query(Person).count() == 1
    assert db.query(Team).count() == 1
