"""Evidence gate ở tầng endpoint: fact bịa KHÔNG BAO GIỜ chạm database.

Test ở test_evidence.py chứng minh hàm gate đúng. Bộ này chứng minh gate thật sự nằm TRÊN
đường đi của POST /extract — hàm đúng mà không ai gọi thì vô nghĩa.

Gọi thẳng hàm router với session sqlite (không qua TestClient) để khỏi chạy startup event
của app — cái đó retry Postgres 30 giây.
"""
from app import llm_client
from app.models import Blocker, SourceDocument, Task
from app.routers.extract import extract_update
from app.schemas import ExtractionResult, ExtractRequest

SOURCE = "Form đăng ký chưa mở được vì còn chờ poster final từ team Design."

# fixture `db` (Postgres pgvector) nằm ở tests/conftest.py — dùng chung, không còn SQLite.


def _fake_llm(result: ExtractionResult, monkeypatch):
    # actor kwarg: khớp chữ ký thật llm_client.extract (d0c8887 — dispatch actor attribution)
    monkeypatch.setattr(llm_client, "extract",
                        lambda content, actor=None: (result, "scripted", "req-1"))


def test_fact_bia_khong_vao_db(db, monkeypatch):
    """Model trả về task có quote không tồn tại trong nguồn → 0 dòng trong DB."""
    _fake_llm(ExtractionResult(
        summary="s",
        tasks=[{"title": "Giải ngân 500 triệu", "status": "todo",
                "source_quote": "chuyển 500 triệu cho Trần Văn A"}],
    ), monkeypatch)

    resp = extract_update(ExtractRequest(content=SOURCE), db)

    assert db.query(Task).count() == 0, "fact bịa đã lọt vào DB — bất biến lõi bị vỡ"
    assert resp.extraction.tasks == []
    assert any("Giải ngân 500 triệu" in m for m in resp.extraction.missing_information)


def test_fact_that_duoc_auto_commit(db, monkeypatch):
    """CR-015 §1: qua đủ 2 gate → auto-commit thẳng, confirmed do HỆ THỐNG đặt."""
    _fake_llm(ExtractionResult(
        summary="s",
        blockers=[{"title": "Chờ poster", "type": "external_dependency",
                   "affected_work": "Mở form đăng ký",
                   "source_quote": "còn chờ poster final từ team Design"}],
    ), monkeypatch)

    resp = extract_update(ExtractRequest(content=SOURCE), db)

    rows = db.query(Blocker).all()
    assert len(rows) == 1
    assert rows[0].state == "confirmed", "CR-015: record hợp lệ phải auto-commit, không còn draft"
    assert rows[0].confirmed_by == "system:auto"
    assert rows[0].confirmed_at is not None
    assert resp.record_ids["blockers"] == [rows[0].id], "record_ids phải là id đã read-back từ DB"


def test_nguon_luu_nguyen_van_khong_bi_chuan_hoa(db, monkeypatch):
    """Gate chỉ chuẩn hoá để SO SÁNH. Nguồn là bất biến, phải lưu đúng từng ký tự."""
    raw = "Form  đăng ký\n\nchưa mở được vì còn chờ poster final từ team Design."
    _fake_llm(ExtractionResult(summary="s"), monkeypatch)

    extract_update(ExtractRequest(content=raw), db)

    assert db.query(SourceDocument).one().content == raw


def test_lan_extract_thu_hai_khong_pha_lan_dau(db, monkeypatch):
    """Replay: gọi 2 lần → 2 source riêng (nguồn LUÔN lưu — audit trail), nhưng task
    trùng title TÁI DÙNG bản cũ, record lần 1 còn nguyên (guard 18/07 tối — trước đây
    kỳ vọng 2 task là chính bug '7 bản QR' Lead báo, đã đổi chủ đích)."""
    _fake_llm(ExtractionResult(
        summary="s",
        tasks=[{"title": "Mở form", "status": "blocked",
                "source_quote": "chờ poster final"}],
    ), monkeypatch)

    r1 = extract_update(ExtractRequest(content=SOURCE), db)
    r2 = extract_update(ExtractRequest(content=SOURCE), db)

    assert db.query(SourceDocument).count() == 2
    assert db.query(Task).count() == 1
    task = db.query(Task).one()
    assert r1.record_ids["tasks"] == r2.record_ids["tasks"] == [task.id]
    # record giữ nguồn GỐC (lần đầu tạo) — không bị lần 2 ghi đè
    first_src = min(db.query(SourceDocument).all(), key=lambda s: s.ingested_at)
    assert task.source_id == first_src.id


def test_paste_lai_khong_nhan_ban_task_decision(db, monkeypatch):
    """Guard chống trùng 18/07 tối (fix '7 bản QR'): paste lại cùng nội dung →
    task/decision trùng ĐÚNG title tái dùng bản cũ, KHÔNG tạo record mới."""
    from app.models import Decision

    src = "Cả nhóm thống nhất giữ check-in bằng QR. Mai sẽ in standee."
    result = ExtractionResult(
        summary="s",
        tasks=[{"title": "In standee", "status": "todo", "source_quote": "Mai sẽ in standee"}],
        decisions=[{"title": "Giữ check-in bằng QR",
                    "source_quote": "thống nhất giữ check-in bằng QR"}],
    )
    _fake_llm(result, monkeypatch)
    r1 = extract_update(ExtractRequest(content=src), db)
    assert db.query(Task).count() == 1 and db.query(Decision).count() == 1
    assert r1.reused_tasks == [] and r1.reused_decisions == []

    # paste lần 2 (nguồn mới, nội dung y hệt) → không record mới, id CŨ trả lại
    _fake_llm(result, monkeypatch)
    r2 = extract_update(ExtractRequest(content=src), db)
    assert db.query(Task).count() == 1, "task trùng title đã nhân bản"
    assert db.query(Decision).count() == 1, "decision trùng title đã nhân bản"
    assert r2.record_ids["tasks"] == r1.record_ids["tasks"]
    assert r2.record_ids["decisions"] == r1.record_ids["decisions"]
    assert [t["id"] for t in r2.reused_tasks] == [str(i) for i in r1.record_ids["tasks"]]
    assert [d["id"] for d in r2.reused_decisions] == [str(i) for i in r1.record_ids["decisions"]]
    # title khác hoa/thường + khoảng trắng vẫn bắt trùng (NFC/casefold/strip)
    result3 = ExtractionResult(
        summary="s",
        tasks=[{"title": "  in STANDEE ", "status": "todo", "source_quote": "Mai sẽ in standee"}],
    )
    _fake_llm(result3, monkeypatch)
    extract_update(ExtractRequest(content=src), db)
    assert db.query(Task).count() == 1
