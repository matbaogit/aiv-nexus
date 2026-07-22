"""DISP-22: POST /search nối compose_search_answer, fail-closed no-evidence.

Gọi thẳng hàm router `search(req, db, adapter=<scripted>)` với fixture `db` (Postgres
pgvector, tests/conftest.py) — như các test router khác. "Offline" = adapter scripted,
KHÔNG gọi LLM live; DB thật. Chứng minh 4 nhánh: answered (source ⊆ used_ids),
citation-gate hạ về no-evidence, no-hits không gọi model, compose lỗi fail-closed.
"""
import json
from datetime import datetime, timezone

from app.config import NO_EVIDENCE_MESSAGE
from app.models import AuditLog, Blocker, SourceDocument
from app.routers import search as search_module
from app.routers.search import search
from app.schemas import SearchRequest
from llm.adapter.base import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.config import ENV_VARS
from llm.embedding import DeterministicStubEmbedder

QUOTE = "Form đăng ký chưa mở được vì còn chờ poster final từ team Design."
QUESTION = "Form đăng ký đang bị chặn bởi cái gì?"


def _seed_confirmed_blocker(db, quote=QUOTE):
    """1 blocker confirmed + source của nó — đủ để retrieval keyword khớp 'form'."""
    src = SourceDocument(type="status_update", content=quote, author="Đông", team="AI")
    db.add(src)
    db.flush()
    db.add(Blocker(
        title="Chờ poster final từ Design", type="external_dependency",
        affected_work="Mở form đăng ký", source_quote=quote, source_id=src.id,
        state="confirmed", confirmed_at=datetime.now(timezone.utc),
        confirmed_by="system:auto"))
    db.commit()
    return src.id


def _scripted_driver_adapter(monkeypatch, tmp_path, responses):
    """Như _scripted_adapter nhưng trả kèm driver — test soi message đã render (DISP-27)."""
    for var in ENV_VARS:
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("AI_PRIMARY", "scripted")
    monkeypatch.setenv("AI_CACHE", "off")
    monkeypatch.setenv("AI_CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setenv("AI_LOG_DIR", str(tmp_path / "logs"))
    driver = ScriptedDriver(responses)
    return AIAdapter(drivers={"scripted": driver}), driver


def _scripted_adapter(monkeypatch, tmp_path, responses):
    """AIAdapter primary=scripted, cache off, cache/log vào tmp — hermetic, không live."""
    return _scripted_driver_adapter(monkeypatch, tmp_path, responses)[0]


def _search_audits(db):
    return [json.loads(a.detail) for a in
            db.query(AuditLog).filter(AuditLog.event == "search_answered").all()]


# (a) compose trả answer + used_ids ⊆ evidence → answer set, provider thật, sources ⊆ used_ids
def test_answered_surfaces_answer_and_only_cited_sources(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)
    adapter = _scripted_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", '
        '"answer": "Form đăng ký bị chặn vì còn chờ poster final từ team Design.", '
        '"supporting_ids": ["EV-0"]}'
    ])

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert resp.no_evidence is False
    assert resp.answer and "poster final" in resp.answer
    assert resp.provider == "scripted"          # provider THẬT, không còn "skeleton"
    assert resp.request_id
    assert len(resp.sources) == 1 and resp.sources[0].quote == QUOTE
    audits = _search_audits(db)
    assert any(a.get("provider") == "scripted" and a.get("used_ids") == ["EV-0"] for a in audits)
    assert not any(a.get("provider") == "skeleton" for a in audits)


# (b) compose trả answer=None (ở đây: model trích id ngoài evidence → facade fail-closed
#     citation ⊄ evidence) → no_evidence + đúng NO_EVIDENCE_MESSAGE. Endpoint KHÔNG nới gate.
def test_citation_outside_evidence_falls_back_to_no_evidence(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)
    adapter = _scripted_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "câu bịa không nguồn", '
        '"supporting_ids": ["EV-999"]}'
    ])

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert resp.no_evidence is True
    assert resp.answer == NO_EVIDENCE_MESSAGE
    assert resp.sources == []


# (c) không hits → refusal (nhánh cũ, không đổi) và compose KHÔNG được gọi
def test_no_hits_refuses_without_calling_model(db, monkeypatch, tmp_path):
    # DB rỗng (fixture drop/create sạch) → không record confirmed nào khớp
    driver = ScriptedDriver([])  # cạn kịch bản: nếu bị gọi sẽ raise → test đỏ
    for var in ENV_VARS:
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("AI_PRIMARY", "scripted")
    monkeypatch.setenv("AI_CACHE", "off")
    monkeypatch.setenv("AI_CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setenv("AI_LOG_DIR", str(tmp_path / "logs"))
    adapter = AIAdapter(drivers={"scripted": driver})

    resp = search(SearchRequest(question="Ngân sách năm 2027 của AIV là bao nhiêu?"),
                  db, adapter=adapter)

    assert resp.no_evidence is True
    assert resp.answer == NO_EVIDENCE_MESSAGE
    assert resp.sources == []
    assert driver.calls == []  # compose không chạm model


# (e) DISP-27 fix Q3: evidence mang record_title + owner_or_author của record vào compose
def test_evidence_carries_record_title_and_owner_to_compose(db, monkeypatch, tmp_path):
    src = SourceDocument(type="status_update", content=QUOTE, author="Đông", team="AI")
    db.add(src)
    db.flush()
    db.add(Blocker(
        title="Chờ poster final từ Design", type="external_dependency",
        dependency_owner_or_team="team Design", deadline_text="trước thứ Năm 25/07",
        affected_work="Mở form đăng ký", source_quote=QUOTE, source_id=src.id,
        state="confirmed", confirmed_at=datetime.now(timezone.utc),
        confirmed_by="system:auto"))
    db.commit()
    adapter, driver = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Team Design phụ trách poster final.", '
        '"supporting_ids": ["EV-0"]}'
    ])

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert resp.no_evidence is False
    user_msg = driver.calls[0]["user"]
    assert 'record_title="Chờ poster final từ Design"' in user_msg
    assert 'owner_or_author="team Design"' in user_msg  # blocker→dependency_owner_or_team
    # PART 2: deadline_text của record đi vào attr deadline VERBATIM (rule 8 + Example 5)
    assert 'deadline="trước thứ Năm 25/07"' in user_msg


# (e2) DISP-27: record không có owner → fallback author của SourceDocument
def test_owner_falls_back_to_source_author(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)  # blocker KHÔNG set dependency_owner_or_team, src.author="Đông"
    adapter, driver = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Đông báo form bị chặn vì chờ poster.", '
        '"supporting_ids": ["EV-0"]}'
    ])

    search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert 'owner_or_author="Đông"' in driver.calls[0]["user"]
    # PART 2 chiều vắng: record KHÔNG có deadline_text → attr deadline không render
    # (rule 8: vắng attr = "không có hạn ghi nhận" — attr rỗng sẽ làm model hiểu sai)
    assert "deadline=" not in driver.calls[0]["user"]


# (e3) PART 2 fix dedupe: task + blocker extract từ CÙNG một câu (chung quote + source)
# → mỗi record giữ block riêng; trước fix, dedupe (quote, sid) nuốt block của Task
# (Blocker duyệt trước) ⇒ mất record_title/deadline của task, model refuse oan câu hỏi hạn.
def test_records_sharing_quote_each_keep_evidence_block(db, monkeypatch, tmp_path):
    from app.models import Task
    quote = "Em chưa export được danh sách volunteer vì chưa có quyền vào sheet Vận hành."
    src = SourceDocument(type="status_update", content=quote, author="Đông", team="AI")
    db.add(src)
    db.flush()
    common = dict(source_quote=quote, source_id=src.id, state="confirmed",
                  confirmed_at=datetime.now(timezone.utc), confirmed_by="system:auto")
    db.add(Blocker(title="Chưa có quyền truy cập sheet Vận hành", type="resource_access",
                   affected_work="Export danh sách volunteer", **common))
    db.add(Task(title="Export danh sách volunteer", status="blocked", owner="Đức",
                deadline_text="tuần này", **common))
    db.commit()
    adapter, driver = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Hạn export danh sách volunteer là tuần này.", '
        '"supporting_ids": ["EV-1"]}'
    ])

    resp = search(SearchRequest(question="Hạn export danh sách volunteer?"), db, adapter=adapter)

    user_msg = driver.calls[0]["user"]
    assert 'record_title="Chưa có quyền truy cập sheet Vận hành"' in user_msg
    assert 'record_title="Export danh sách volunteer"' in user_msg  # trước fix: bị nuốt
    assert 'deadline="tuần này"' in user_msg
    assert resp.no_evidence is False


# ===== DISP-26-v2: hybrid vector + kill-switch SEARCH_VECTOR (qua HÀM search thật) =====

# Câu hỏi KHÔNG chung token nào với record bên dưới → keyword miss cả 2 lượt stopword;
# "gần nghĩa" mô phỏng bằng cách seed embedding record = vector stub của CHÍNH câu hỏi
# (stub không biết đồng nghĩa — cosine 1.0 thay cho "câu đồng nghĩa" thật).
SEMANTIC_QUESTION = "Ấn phẩm quảng bá còn kẹt khâu nào?"
SEMANTIC_QUOTE = "Hợp đồng với xưởng chưa được duyệt."


def _seed_semantic_blocker(db, embedding):
    src = SourceDocument(type="status_update", content=SEMANTIC_QUOTE, author="Đông", team="AI")
    db.add(src)
    db.flush()
    db.add(Blocker(
        title="Chờ duyệt hợp đồng với xưởng", type="approval",
        dependency_owner_or_team="Hà", affected_work="Gửi bản thiết kế",
        source_quote=SEMANTIC_QUOTE, source_id=src.id, embedding=embedding,
        state="confirmed", confirmed_at=datetime.now(timezone.utc),
        confirmed_by="system:auto"))
    db.commit()


# (v-a) SEARCH_VECTOR=off → keyword thuần, embed KHÔNG BAO GIỜ được gọi (zero regression)
def test_search_vector_off_never_touches_embedding(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)
    adapter, _ = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Form bị chặn vì chờ poster.", '
        '"supporting_ids": ["EV-0"]}'
    ])
    embed_calls: list = []
    monkeypatch.setattr(search_module, "SEARCH_VECTOR", False)
    monkeypatch.setattr(search_module, "embed_text",
                        lambda *a, **k: embed_calls.append(a) or [0.0])

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert resp.no_evidence is False and len(resp.sources) == 1
    assert embed_calls == []  # off = nhánh vector bỏ hẳn


# (v-b) on + câu keyword-miss nhưng vector-hit → có evidence, trả được tên (Q3 qua vector)
def test_vector_branch_recovers_keyword_miss_and_answers_owner(db, monkeypatch, tmp_path):
    stub = DeterministicStubEmbedder()
    _seed_semantic_blocker(db, embedding=stub.embed([SEMANTIC_QUESTION])[0])
    adapter, driver = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Hà đang phụ trách; hợp đồng với xưởng chưa được duyệt.", '
        '"supporting_ids": ["EV-0"]}'
    ])
    monkeypatch.setattr(search_module, "SEARCH_VECTOR", True)
    monkeypatch.setattr(search_module, "embed_text", lambda q, **k: stub.embed([q])[0])

    resp = search(SearchRequest(question=SEMANTIC_QUESTION), db, adapter=adapter)

    assert resp.no_evidence is False
    assert "Hà" in resp.answer
    user_msg = driver.calls[0]["user"]
    assert SEMANTIC_QUOTE in user_msg                    # evidence đến từ nhánh vector
    assert 'owner_or_author="Hà"' in user_msg            # enrich DISP-27 vẫn áp cho vector-hit
    assert len(resp.sources) == 1 and resp.sources[0].quote == SEMANTIC_QUOTE


# (v-c) Q6 off-topic: vector nhả evidence rác (không ngưỡng) → compose gate giữ,
#       refusal ĐÚNG NGUYÊN VĂN — không đổi hợp đồng fail-closed
def test_offtopic_question_still_refuses_verbatim_with_vector_on(db, monkeypatch, tmp_path):
    stub = DeterministicStubEmbedder()
    _seed_semantic_blocker(db, embedding=stub.embed(["Chờ duyệt hợp đồng với xưởng"])[0])
    adapter, driver = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "INSUFFICIENT_EVIDENCE", "answer": null, "supporting_ids": []}'
    ])
    monkeypatch.setattr(search_module, "SEARCH_VECTOR", True)
    monkeypatch.setattr(search_module, "embed_text", lambda q, **k: stub.embed([q])[0])

    resp = search(SearchRequest(question="Tổng ngân quỹ năm 2027 là bao nhiêu?"),
                  db, adapter=adapter)

    assert resp.no_evidence is True
    assert resp.answer == NO_EVIDENCE_MESSAGE            # nguyên văn, không sửa chữ nào
    assert resp.sources == []
    # [duydong→duc] 19/07: ngưỡng cosine _VECTOR_MIN_COSINE lọc record off-topic (cosine ~0 < 0.5)
    # NGAY Ở RETRIEVAL → union rỗng → refuse mà KHÔNG gọi compose (trước DISP-29 để compose gate,
    # driver.calls==1; giờ lọc sớm nên ==0). Refusal verbatim vẫn đúng — gate compose vẫn được
    # các test citation-⊄-evidence khác phủ.
    assert len(driver.calls) == 0


# (v-d) on nhưng embed lỗi (thiếu key/provider chết) → fail-soft về keyword thuần
def test_vector_embed_failure_degrades_to_keyword(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)
    adapter, _ = _scripted_driver_adapter(monkeypatch, tmp_path, [
        '{"answer_status": "ANSWERED", "answer": "Form bị chặn vì chờ poster.", '
        '"supporting_ids": ["EV-0"]}'
    ])
    monkeypatch.setattr(search_module, "SEARCH_VECTOR", True)

    def _boom(*a, **k):
        raise RuntimeError("embedding down")
    monkeypatch.setattr(search_module, "embed_text", _boom)

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)

    assert resp.no_evidence is False and len(resp.sources) == 1  # keyword vẫn sống


# (v-e) DISP-29-fix: fact TRÙNG LẶP (seed/import lặp) KHÔNG được chiếm trọn vector top-k.
# Bug live 18/07: cùng một việc ("In standee") extract từ 7 SourceDocument → 7 record cùng
# title+owner+quote, embedding title-only trùng khít → cosine bằng nhau → phủ kín top-5;
# sau dedupe endpoint còn 1 evidence ⇒ "Tra cứu chỉ hiện 1 kết quả". Fix: gom fact TRƯỚC khi
# cắt k → top-k = k record PHÂN BIỆT. Ở đây mọi record chung 1 vector (cosine tie) để chứng
# minh việc gộp không phụ thuộc điểm số, chỉ phụ thuộc fact-key.
def test_vector_dedupes_facts_before_topk(db, monkeypatch):
    stub = DeterministicStubEmbedder()
    # Record trùng vector CÂU HỎI → cosine=1.0 (qua ngưỡng _VECTOR_MIN_COSINE) VÀ bằng nhau
    # giữa các record (tie) → test đúng phần DEDUP theo fact, không bị ngưỡng lọc oan.
    same = stub.embed(["bất kỳ câu hỏi nào"])[0]

    def _add_blocker(title, quote, owner, sid_content):
        src = SourceDocument(type="status_update", content=sid_content, author="Linh", team="Ops")
        db.add(src)
        db.flush()
        db.add(Blocker(
            title=title, type="approval", dependency_owner_or_team=owner,
            affected_work="x", source_quote=quote, source_id=src.id, embedding=same,
            state="confirmed", confirmed_at=datetime.now(timezone.utc),
            confirmed_by="system:auto"))

    for i in range(7):  # 7 bản sao CÙNG fact (khác source_id)
        _add_blocker("In standee", "Việc in standee giao cho Linh, hạn thứ Sáu.", "Linh", f"dup-{i}")
    _add_blocker("Mở form đăng ký", "Form mở thứ Hai.", "Hà", "src-a")   # 2 fact khác
    _add_blocker("Chốt sơ đồ khu thi", "Sơ đồ chốt chiều nay.", "Minh", "src-b")
    db.commit()
    monkeypatch.setattr(search_module, "SEARCH_VECTOR", True)
    monkeypatch.setattr(search_module, "embed_text", lambda q, **k: stub.embed([q])[0])

    hits = search_module._vector_hits(db, "bất kỳ câu hỏi nào", k=5)

    titles = [h[2] for h in hits]
    assert titles.count("In standee") == 1  # 7 bản sao gộp còn 1, KHÔNG chiếm hết top-k
    assert set(titles) == {"In standee", "Mở form đăng ký", "Chốt sơ đồ khu thi"}
    assert len(hits) == 3  # k=5 nhưng chỉ có 3 fact PHÂN BIỆT → trả đủ 3, không nhồi bản sao


# (d) compose raise ProcessingFailure → fail-closed no_evidence, KHÔNG 500
def test_compose_error_fails_closed(db, monkeypatch, tmp_path):
    _seed_confirmed_blocker(db)
    # driver ném lỗi thô → classify FATAL → ProcessingFailure (1 chạm, không failover)
    adapter = _scripted_adapter(monkeypatch, tmp_path,
                                [RuntimeError("compose boom (scripted)")])

    resp = search(SearchRequest(question=QUESTION), db, adapter=adapter)  # KHÔNG raise

    assert resp.no_evidence is True
    assert resp.answer == NO_EVIDENCE_MESSAGE
    assert resp.sources == []
    audits = _search_audits(db)
    assert any(a.get("provider") == "error" for a in audits)
