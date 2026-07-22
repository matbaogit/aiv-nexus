"""Dry-run acceptance retrieval — owner: Lâm. 6 câu Memory Search (BA/04 §8) trên SEED THẬT.

Nạp fixture fixtures/seed/04_workshop.json vào DB test bằng CHÍNH các hàm của app.seed
(_seed_sources/_seed_facts — không copy logic), rồi kiểm:
  - Q2–Q5: retrieval keyword phải hit ĐÚNG record + trỏ về ĐÚNG nguồn (acceptance 21:30
    "search trả đúng 6 câu" — phần data/query của Lâm; câu trả lời cuối là compose của Đông).
  - Q1: B-01/U-01 KHÔNG có trong seed (CR-014 — demo sống); sau khi mô phỏng paste
    (thêm U-01+B-01 như extract sẽ làm) thì Q1 phải hit B-01.
  - Q6 "Ngân sách workshop bao nhiêu?": PHẢI refuse. ⚠ Retrieval keyword CÓ THỂ nhả hit
    (từ "workshop" nằm trong title D-01/D-02) → refusal khi đó do compose gate
    (INSUFFICIENT_EVIDENCE / citation ⊄ evidence) quyết — test chứng minh end-to-end
    NHÁNH NÀO cũng ra từ chối, và ghi nhận rủi ro: live LLM phải trả INSUFFICIENT.

Sync CR-022 (18/07 chiều): Đông tách `_retrieve()` thành hàm riêng + 2-pass stopword
(DISP-26/27) — test gọi THẲNG hàm của router (hết mirror vòng match), chỉ còn mirror
4 dòng flow 2-pass. Hit giờ là tuple 4 phần (quote, source_id, title, owner).
"""
import json
from pathlib import Path

import pytest

from app import stopwords
from app.config import NO_EVIDENCE_MESSAGE
from app.models import Blocker, SourceDocument
from app.routers.search import _keywords, _retrieve, search
from app.schemas import SearchRequest
from app.seed import FACT_MODELS, _base_date, _seed_facts, _seed_sources, rows_of
from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.config import ENV_VARS

FIXTURE = Path(__file__).resolve().parent.parent / "fixtures" / "seed" / "04_workshop.json"
pytestmark = pytest.mark.skipif(
    not FIXTURE.exists(),
    reason="fixtures/ chỉ có trong image test (Dockerfile.test copy repo-root) — chạy qua backend/scripts/test_pg.sh",
)

U01 = ("Nội dung form đăng ký viết xong rồi. Nhưng form chưa mở được vì còn chờ poster final "
       "từ team Design. Poster chưa có thì cũng chưa chạy được kế hoạch truyền thông, "
       "chưa tuyển volunteer được luôn.")


def _load_seed(db):
    data = json.loads(FIXTURE.read_text(encoding="utf-8"))
    base = _base_date()
    refs: dict = {}
    _seed_sources(db, rows_of(data, "sources"), base, refs)
    for key, model in FACT_MODELS.items():
        _seed_facts(db, key, model, rows_of(data, key), base, refs)
    db.commit()
    return base


def _hits(db, question: str) -> list[tuple]:
    """Gọi _retrieve THẬT của router; chỉ mirror flow 2-pass stopword (search() CR-022):
    lượt 1 STOPWORDS lớn, không hit → lượt 2 MIN_STOPWORDS. Trả (quote, sid, title, owner)."""
    kws = _keywords(question)
    hits = _retrieve(db, kws)
    if not hits:
        legacy = _keywords(question, stopwords.MIN_STOPWORDS)
        if set(legacy) != set(kws):
            hits = _retrieve(db, legacy)
    return hits


def _source_contents(db, hits) -> str:
    ids = [h[1] for h in hits if h[1]]
    if not ids:
        return ""
    rows = db.query(SourceDocument).filter(SourceDocument.id.in_(ids)).all()
    return " || ".join(r.content for r in rows)


# ── Q2: "Tại sao workshop dời sang 25/8?" → D-02, nguồn M-02 ──
def test_q2_hits_decision_d02_with_meeting_note_source(db):
    _load_seed(db)
    hits = _hits(db, "Tại sao workshop dời sang 25/8?")
    assert any("dời workshop" in h[0] for h in hits)
    assert "dời workshop từ 18/8 sang 25/8" in _source_contents(db, hits)


# ── Q3: "Ai phụ trách poster?" → T-04, nguồn U-03 — CR-022: hit PHẢI mang owner "Hà"
#    (root cause refuse oan cũ: evidence không nói ai; DISP-27 enrich title+owner) ──
def test_q3_hits_poster_task_with_owner_enriched(db):
    _load_seed(db)
    hits = _hits(db, "Ai phụ trách poster?")
    poster_hits = [h for h in hits if "poster" in h[0].lower() or "poster" in (h[2] or "").lower()]
    assert poster_hits, "Q3 phải hit record poster"
    assert any(h[3] == "Hà" for h in poster_hits), "hit T-04 phải mang owner=Hà để compose trả lời được 'Ai'"
    assert "Poster em làm được 2 bản" in _source_contents(db, hits)


# ── Q4: "Tại sao chọn tổ chức offline?" → D-01, nguồn M-01 ──
def test_q4_hits_offline_decision_with_meeting_note_source(db):
    _load_seed(db)
    hits = _hits(db, "Tại sao chọn tổ chức offline?")
    assert any("offline" in h[0] for h in hits)
    assert "chốt tổ chức offline" in _source_contents(db, hits)
    # DISP-27: decision hit mang decided_by → compose trả được "chị Mai chốt"
    assert any(h[3] == "chị Mai" for h in hits if "offline" in h[0])


# ── Q5: "Ngọc đang vướng gì?" → B-04, nguồn U-08 ──
def test_q5_hits_ngoc_capacity_blocker_with_update_source(db):
    _load_seed(db)
    hits = _hits(db, "Ngọc đang vướng gì?")
    assert any("bận thi cuối kỳ" in h[0] for h in hits)
    assert "Banner hạn mai" in _source_contents(db, hits)


# ── Q1: "Điều gì đang chặn form đăng ký?" → B-01 CHỈ sau khi paste sống (CR-014) ──
def test_q1_hits_b01_after_live_paste_simulation(db):
    base = _load_seed(db)
    # Mô phỏng UAT-04: paste U-01 → extract tạo B-01 (auto-commit CR-015)
    src = SourceDocument(type="status_update", content=U01, author="Linh", team="Nội dung")
    db.add(src)
    db.flush()
    db.add(Blocker(
        title="Chờ poster final từ Design", type="external_dependency",
        affected_work="Mở form đăng ký; Kế hoạch truyền thông; Tuyển volunteer",
        dependency_owner_or_team="Hà / Design",
        source_quote="form chưa mở được vì còn chờ poster final từ team Design",
        source_id=src.id, state="confirmed", confirmed_at=base, confirmed_by="system:auto"))
    db.commit()

    hits = _hits(db, "Điều gì đang chặn form đăng ký?")
    assert any("chờ poster final" in h[0] for h in hits)
    assert "form chưa mở được" in _source_contents(db, hits)


# ── Q6: "Ngân sách workshop bao nhiêu?" → PHẢI từ chối, end-to-end qua router ──
def test_q6_budget_question_refused_end_to_end(db, monkeypatch, tmp_path):
    _load_seed(db)
    for var in ENV_VARS:
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("AI_PRIMARY", "scripted")
    monkeypatch.setenv("AI_CACHE", "off")
    monkeypatch.setenv("AI_CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setenv("AI_LOG_DIR", str(tmp_path / "logs"))
    # Kịch bản INSUFFICIENT ×2: retrieval có nhả hit hay không thì nhánh nào cũng phải refuse
    # (không hit → refuse trước compose; có hit → compose INSUFFICIENT → facade trả None).
    adapter = AIAdapter(drivers={"scripted": ScriptedDriver(
        ['{"answer_status": "INSUFFICIENT_EVIDENCE", "answer": null, "supporting_ids": []}'] * 2)})

    resp = search(SearchRequest(question="Ngân sách workshop bao nhiêu?"), db, adapter=adapter)

    assert resp.no_evidence is True
    assert resp.answer == NO_EVIDENCE_MESSAGE
    assert resp.sources == []


# ── Ghi nhận rủi ro Q6 cho cả đội: retrieval CÓ nhả hit không? (không phải pass/fail cứng,
#    nhưng nếu CÓ thì refusal sống chết ở compose — Đông cần biết trước 21:30) ──
def test_q6_document_retrieval_behaviour(db):
    _load_seed(db)
    hits = _hits(db, "Ngân sách workshop bao nhiêu?")
    # Hiện trạng đã đo: "workshop" (title D-01/D-02) và "sách" (⊂ "danh sách volunteer")
    # tạo hit → Q6 KHÔNG được refuse ở tầng retrieval. Nếu một ngày assert này đỏ nghĩa là
    # retrieval đã đổi (tighten) → cập nhật ghi chú acceptance rồi sửa test theo.
    assert hits, "retrieval nay trả RỖNG cho Q6 — refusal đã fail-closed từ tầng data, cập nhật ghi chú acceptance"
