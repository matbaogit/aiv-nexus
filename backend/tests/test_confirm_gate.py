"""Confirm endpoint (legacy sau CR-015) — draft không vào Pulse vẫn là bất biến.

CR-015 đổi ngữ nghĩa: record hợp lệ được AUTO-COMMIT ngay ở extract (test_extract_gate +
test_post_moderation); draft chỉ còn là trạng thái sót/fail-validate. POST /records/confirm
giữ nguyên hành vi cho draft đó — bộ test này chứng minh endpoint vẫn đúng (idempotent,
read-back, audit) và draft tuyệt đối không lên Pulse chừng nào chưa được flip.
"""
import uuid

import pytest
from sqlalchemy.orm import sessionmaker

from app.models import AuditLog, Blocker, Task
from app.routers.pulse import get_pulse
from app.routers.records import confirm_records
from app.schemas import ConfirmRequest

# fixture `db` (Postgres pgvector) nằm ở tests/conftest.py — dùng chung, không còn SQLite.


def _draft_task(db, title="Mở form đăng ký", status="blocked") -> uuid.UUID:
    t = Task(title=title, status=status, source_quote="q", state="draft")
    db.add(t)
    db.commit()
    return t.id


def _draft_blocker(db, title="Chờ poster") -> uuid.UUID:
    b = Blocker(title=title, type="external_dependency", affected_work="Mở form",
                source_quote="q", state="draft")
    db.add(b)
    db.commit()
    return b.id


# --- positive ----------------------------------------------------------------

def test_confirm_flips_draft_to_confirmed(db):
    tid = _draft_task(db)
    out = confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)
    assert out["confirmed"]["tasks"] == [tid]
    assert out["confirmed_now"] == 1
    db.expire_all()
    assert db.get(Task, tid).state == "confirmed"


def test_confirm_writes_one_audit_row(db):
    tid = _draft_task(db)
    confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)
    rows = db.query(AuditLog).filter(AuditLog.event == "extraction_confirmed").all()
    assert len(rows) == 1
    assert str(tid) in rows[0].detail  # audit ghi lại id đã confirm


# --- bypass: draft không được xuất hiện ở Pulse khi CHƯA confirm -------------

def test_draft_khong_vao_pulse(db):
    """Bất biến không cắt: record draft (chưa ai confirm) tuyệt đối không lên Pulse."""
    _draft_task(db, title="Việc còn draft")
    _draft_blocker(db, title="Blocker còn draft")
    pulse = get_pulse(db)
    titles = ([t["title"] for t in pulse["confirmed_items"]["tasks"]]
              + [b["title"] for b in pulse["confirmed_items"]["blockers"]])
    assert "Việc còn draft" not in titles
    assert "Blocker còn draft" not in titles


def test_confirmed_moi_vao_pulse(db, monkeypatch):
    # Cô lập khỏi rule engine của Lâm (app/rules/engine.py) — test này kiểm tra confirm gate
    # + hiển thị confirmed_items, không phải tính risk. evaluate() được test riêng bên Lâm.
    monkeypatch.setattr("app.routers.pulse.evaluate", lambda tasks, blockers: [])
    tid = _draft_task(db, title="Việc đã confirm")
    assert "Việc đã confirm" not in [t["title"] for t in get_pulse(db)["confirmed_items"]["tasks"]]
    confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)
    assert "Việc đã confirm" in [t["title"] for t in get_pulse(db)["confirmed_items"]["tasks"]]


def test_confirm_khong_dung_id_khong_confirm_gi(db):
    """Gửi id không tồn tại → không có gì bị confirm, không audit row."""
    _draft_task(db)
    out = confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[uuid.uuid4()]), db)
    assert out["confirmed_now"] == 0
    assert out["confirmed"]["tasks"] == []
    assert db.query(AuditLog).count() == 0


# --- replay / idempotency ----------------------------------------------------

def test_confirm_hai_lan_mot_state_mot_audit(db):
    """Bấm confirm 2 lần cùng record: state confirmed 1 lần, CHỈ 1 audit row, lần 2 no-op."""
    tid = _draft_task(db)
    first = confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)
    second = confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)

    assert first["confirmed_now"] == 1
    assert second["confirmed_now"] == 0, "lần 2 không được flip lại"
    assert second["confirmed"]["tasks"] == [tid], "read-back vẫn báo đúng trạng thái confirmed"
    assert db.query(AuditLog).filter(AuditLog.event == "extraction_confirmed").count() == 1, \
        "no-op confirm KHÔNG được đẻ thêm audit row"


# --- read-back: báo cáo dựa trên DB, không phải bộ nhớ -----------------------

def test_readback_phan_anh_dung_db(db):
    """Read-back phải khớp truy vấn DB độc lập (fresh session) — không đọc cache trong RAM."""
    tid = _draft_task(db)
    out = confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)

    # session khác hẳn, identity map rỗng → chỉ thấy dữ liệu đã commit
    fresh = sessionmaker(bind=db.get_bind(), expire_on_commit=False)()
    persisted = [t.id for t in fresh.query(Task).filter(Task.state == "confirmed").all()]
    fresh.close()
    assert out["confirmed"]["tasks"] == persisted


# --- failure injection: commit hỏng → không có state một nửa -----------------

def test_commit_hong_khong_de_lai_state_mot_nua(db, monkeypatch):
    """Nếu commit ném lỗi giữa chừng → rollback, không record nào chuyển confirmed."""
    tid = _draft_task(db)

    def boom():
        raise RuntimeError("db mất kết nối giữa transaction")
    monkeypatch.setattr(db, "commit", boom)

    with pytest.raises(RuntimeError):
        confirm_records(ConfirmRequest(source_id=uuid.uuid4(), task_ids=[tid]), db)

    db.rollback()
    db.expire_all()
    assert db.get(Task, tid).state == "draft", "commit hỏng mà record vẫn bị đổi = mất toàn vẹn"
