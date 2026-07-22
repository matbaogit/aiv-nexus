"""CR-025 — GET /repository snapshot: shape RepositorySnapshot + quy tắc derive giống mock.

Gọi thẳng hàm router với session PG test (pattern như test_confirm_gate). Auth test riêng
ở test_auth (dependency router-level, không chạm ở đây).
"""
import uuid
from datetime import datetime, timezone

import pytest

from app.models import Blocker, Decision, SourceDocument, Task
from app.models_linking import BlockerTaskLink, Person
from app.routers.repository import repository_snapshot

NOW = datetime(2026, 7, 18, 12, 0, tzinfo=timezone.utc)
AUTO = dict(state="confirmed", confirmed_at=NOW, confirmed_by="system:auto")


def _seed(db):
    src = SourceDocument(content="Form chưa mở được vì chờ banner. Chi tiết thêm ở dưới.",
                        author="Minh", team="Community")
    db.add(src)
    db.flush()
    task = Task(title="Mở form đăng ký", status="in_progress", source_quote="q",
                source_id=src.id, **AUTO)
    blocker = Blocker(title="Chờ banner", type="external_dependency",
                      affected_work="Mở form đăng ký; ;Mở form đăng ký; Đăng bài",
                      dependency_owner_or_team="Design", source_quote="q",
                      source_id=src.id, **AUTO)
    db.add_all([task, blocker])
    db.flush()
    db.add(BlockerTaskLink(blocker_id=blocker.id, task_id=task.id,
                           similarity=0.99, affected_item="Mở form đăng ký"))
    db.add(Decision(title="Offline", rationale="networking", decided_by="Lead",
                    source_quote="q", source_id=src.id, **AUTO))
    db.add(Person(name="chị Hà", name_normalized="Hà",
                  mention_trace=[{"record_id": str(task.id), "field": "owner"}]))
    db.commit()
    return src, task, blocker


def test_shape_day_du_7_mang(db):
    _seed(db)
    snap = repository_snapshot(db)
    assert set(snap) == {"documents", "tasks", "blockers", "decisions",
                         "dependencies", "persons", "teams"}
    assert snap["teams"] == []          # empty vẫn là mảng, không thiếu key


def test_title_cat_cau_dau_va_progress_tu_status(db):
    _seed(db)
    snap = repository_snapshot(db)
    assert snap["documents"][0]["title"] == "Form chưa mở được vì chờ banner"
    assert snap["tasks"][0]["progress"] == 50            # in_progress → 50, quy đổi
    assert snap["blockers"][0]["resolved"] is False


def test_dependencies_trim_dedupe_va_enrich_tu_link_that(db):
    _seed(db)
    deps = repository_snapshot(db)["dependencies"]
    # "A; ;A; B" → 2 dòng (trim + bỏ rỗng + dedupe), không nhân đôi vì link
    assert len(deps) == 2
    assert deps[0]["blocked_task"] == "Mở form đăng ký"   # đã khớp link thật → nhãn task
    assert deps[0]["waiting_on"] == "Design"
    assert deps[1]["blocked_task"] == "Đăng bài"          # chưa link → giữ nguyên văn affected


def test_person_mention_count_va_auto_created(db):
    _seed(db)
    persons = repository_snapshot(db)["persons"]
    assert persons[0]["name"] == "chị Hà"
    assert persons[0]["mention_count"] == 1
    assert persons[0]["auto_created"] is True


def test_empty_db_van_du_shape(db):
    snap = repository_snapshot(db)
    assert all(snap[k] == [] for k in snap)
