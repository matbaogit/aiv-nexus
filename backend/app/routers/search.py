"""POST /api/v1/search — retrieval (Lâm) + answer từ evidence (Duy Đông).

Retrieval HYBRID (DISP-29): keyword ∪ vector top-k trên confirmed records — kill-switch
SEARCH_VECTOR (off = keyword thuần, zero regression); nhánh vector fail-soft (embed câu hỏi
lỗi/thiếu key → bỏ, giữ keyword). Union rỗng → refusal ĐÚNG NGUYÊN VĂN config (DoD).
Answer: compose_search_answer (facade) trả câu chỉ dựa trên evidence — citation ⊆ evidence
là GATE CỨNG đã fail-closed trong facade (enforce-schema-evidence-gates); endpoint KHÔNG nới.
Compose lỗi / thiếu-sai citation → hạ về no-evidence, KHÔNG bịa câu trả lời.
"""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from llm.adapter.base import AIAdapter
from llm.adapter.facade import compose_search_answer
from llm.embedding import cosine_similarity, embed_text
from llm.retrieval import dense_rank

from .. import llm_client, stopwords
from ..config import NO_EVIDENCE_MESSAGE, SEARCH_VECTOR
from ..db import get_db
from ..evidence import normalize
from ..models import AuditLog, Blocker, Decision, SourceDocument, Task
from ..schemas import SearchRequest, SearchResponse, SourceCard

router = APIRouter(tags=["search"])


def _keywords(q: str, stopset: frozenset = stopwords.STOPWORDS) -> list[str]:
    # NFC-normalize (dùng CHUNG normalize với evidence gate — cùng một chỗ sửa landmine
    # tiếng Việt NFD/NFC): câu hỏi gõ dạng NFD sẽ không substring-match data NFC,
    # và stopword NFC cũng không khớp → hỏi đúng vẫn bị từ chối oan.
    # stopset mặc định = list lớn vi+en (app/stopwords.py, 18/07): lọc từ đệm "được"/
    # "làm"/"trong"… vốn substring-match gần như MỌI record → bớt evidence rác vào compose.
    q = normalize(q).lower().replace("?", " ")
    return [w for w in q.split() if len(w) > 2 and w not in stopset]


def _retrieve(db: Session, kws: list[str]) -> list[tuple]:
    """Keyword substring-match trên record confirmed → (quote, source_id, title, owner)."""
    hits: list[tuple] = []
    if not kws:
        return hits
    for model in (Blocker, Task, Decision):
        for row in db.query(model).filter(model.state == "confirmed").all():
            text = normalize(
                f"{row.title} {getattr(row, 'rationale', '') or ''} {row.source_quote}").lower()
            if any(k in text for k in kws):
                # DISP-27 (SPEC-RAG-SEARCH §5): Q3 "ai phụ trách" refuse vì quote không chứa
                # tên — evidence phải mang thêm title + owner của RECORD, không chỉ quote.
                # task→owner · blocker→dependency_owner_or_team · decision→decided_by;
                # fail-soft: model nào không có field đó → None (fallback author ở dưới).
                owner = (getattr(row, "owner", None)
                         or getattr(row, "dependency_owner_or_team", None)
                         or getattr(row, "decided_by", None))
                # PART 2 (18/07 tối, dispatch Đông): deadline_text verbatim cho attr
                # `deadline` (rule 8 prompt v1.2.0) — vắng attr nghĩa là "không có hạn
                # ghi nhận", nên record CÓ hạn mà không gắn → model trả lời sai.
                # Decision không có field này → None (attr không render).
                hits.append((row.source_quote, row.source_id, row.title, owner,
                             getattr(row, "deadline_text", None), _record_attrs(row)))
    return hits


# DISP-29 (CR-022) — nhánh vector của hybrid retrieval.
_VECTOR_TOP_K = 5  # số record gần nhất theo cosine bổ sung vào keyword (corpus demo nhỏ)
# Ngưỡng cosine [duydong→duc] 19/07 (sửa DISP-29 "no-threshold"): câu KHÔNG có record liên quan
# thì top-k toàn record RÁC (đo trên demo: nhiễu ~0.44-0.47 vs match thật mentor 0.85/thể lệ 0.70/
# FPT 0.60) nhồi vào evidence làm compose lẫn. 0.5 tách sạch; câu vector yếu <0.5 (kẹt tuần này
# 0.44) keyword/source vẫn gánh (verify không regression). Fail-soft: embed lỗi vẫn bỏ nhánh vector.
_VECTOR_MIN_COSINE = 0.5


def _record_owner(row) -> str | None:
    """Owner cho evidence enrich (DISP-27), giống _retrieve: task→owner ·
    blocker→dependency_owner_or_team · decision→decided_by; không có → None."""
    return (getattr(row, "owner", None)
            or getattr(row, "dependency_owner_or_team", None)
            or getattr(row, "decided_by", None))


def _record_attrs(row) -> dict:
    """Field VẬN HÀNH của record cho answer tổng hợp (18/07): việc bị ảnh hưởng, ai cần tháo
    gỡ, khuyến nghị, trạng thái, cập nhật gần nhất. Chỉ field CÓ giá trị (getattr fail-soft →
    None thì bỏ). Source raw KHÔNG gọi hàm này (attrs rỗng — chỉ có quote/author). suggested_action
    là ĐỀ XUẤT (không phải fact) — prompt gắn nhãn 'Khuyến nghị', không nói như sự thật."""
    a: dict = {}
    if getattr(row, "affected_work", None):
        a["affected_work"] = row.affected_work                       # việc/mục tiêu bị ảnh hưởng
    if getattr(row, "dependency_owner_or_team", None):
        a["depends_on"] = row.dependency_owner_or_team               # ai/bên cần phản hồi/tháo gỡ
    if getattr(row, "suggested_action", None):
        a["suggested_action"] = row.suggested_action                 # ĐỀ XUẤT hành động tiếp theo
    if getattr(row, "status", None):
        a["status"] = row.status                                     # task: todo/doing/done
    elif hasattr(row, "resolved_at"):
        a["status"] = "đã gỡ" if row.resolved_at else "đang mở"      # blocker: suy từ resolved_at
    if getattr(row, "last_update_at", None):
        a["last_update"] = str(row.last_update_at)                   # cập nhật gần nhất (task)
    return a


def _vector_hits(db: Session, question: str, *, k: int = _VECTOR_TOP_K) -> list[tuple]:
    """Top-k task+blocker confirmed gần câu hỏi nhất theo cosine (reuse dense_rank DISP-26).

    Trả CÙNG shape _retrieve (quote, source_id, title, owner) → dùng chung evidence-enrich.
    - Embed câu hỏi qua embed_text (budget EMBED_TIMEOUT_S); lỗi/thiếu key → [] (FAIL-SOFT:
      endpoint degrade về keyword-only, không nổ).
    - Chỉ record CÓ embedding (DISP-28 backfill điền); corpus nhỏ → rank Python.
    - KHÔNG ngưỡng cosine: refusal câu off-topic (Q6) do compose fail-closed lo, không phải
      ở retrieval — giữ đúng hợp đồng no-evidence = union rỗng HOẶC answer=None.
    """
    try:
        qvec = llm_client.call_with_budget(embed_text, llm_client.EMBED_TIMEOUT_S, question)
    except Exception:  # noqa: BLE001 — fail-soft: embed lỗi → bỏ nhánh vector, giữ keyword
        return []
    candidates = [
        (row, row.embedding)
        for model in (Blocker, Task)
        for row in db.query(model).filter(
            model.state == "confirmed", model.embedding.isnot(None)).all()
    ]
    if not candidates:
        return []
    # DISP-29-fix (18/07): gom THEO FACT trước khi cắt top-k. Seed/import lặp cùng một việc từ
    # nhiều SourceDocument (live: "In standee" ×7 — cùng title+owner+quote, khác source_id) →
    # embedding title-only TRÙNG KHÍT → cosine bằng nhau → chiếm trọn top-k, đẩy record liên quan
    # ra ngoài ("Tra cứu chỉ hiện 1 kết quả"). Duyệt theo rank, bỏ fact đã thấy, dừng khi đủ k →
    # top-k = k RECORD PHÂN BIỆT thay vì k bản sao của 1 fact.
    hits: list[tuple] = []
    seen_fact: set = set()
    for r in dense_rank(qvec, candidates, cosine=cosine_similarity, min_cosine=_VECTOR_MIN_COSINE):
        owner = _record_owner(r)
        fact = (normalize(r.title).lower(), r.source_quote, owner)
        if fact in seen_fact:
            continue
        seen_fact.add(fact)
        hits.append((r.source_quote, r.source_id, r.title, owner, r.deadline_text,
                     _record_attrs(r)))
        if len(hits) >= k:
            break
    return hits


# Hybrid KHO DỮ LIỆU (18/07): tra CẢ raw source_documents (info trong update mà không
# thành task/blocker/decision — vd "xin nghỉ khám răng"). Cap top-N để không phun raw chat
# tràn vào compose (compose fail-closed vẫn lo phần từ chối nếu không đúng).
_SOURCE_KEYWORD_TOP = 4
_SOURCE_VECTOR_TOP = 4


def _source_tuple(s) -> tuple:
    """Source raw → shape _retrieve: quote=content, title=None (không phải record),
    owner=author, deadline=None, attrs={} (source không có field vận hành — chỉ quote+author).
    record_title=None nên attr không render (evidence-loop)."""
    return (s.content, s.id, None, s.author, None, {})


def _retrieve_sources(db: Session, kws: list[str], *, n: int = _SOURCE_KEYWORD_TOP) -> list[tuple]:
    """Keyword match trên content của source. Xếp theo SỐ keyword khớp (relevance thô) → top-n."""
    if not kws:
        return []
    scored: list[tuple] = []
    for s in db.query(SourceDocument).all():
        text = normalize(s.content or "").lower()
        matched = sum(1 for k in kws if k in text)
        if matched:
            scored.append((matched, s))
    scored.sort(key=lambda p: -p[0])  # key là int → tie giữ thứ tự, KHÔNG so SourceDocument
    return [_source_tuple(s) for _, s in scored[:n]]


def _vector_source_hits(db: Session, question: str, *, k: int = _SOURCE_VECTOR_TOP) -> list[tuple]:
    """Vector top-k trên source CÓ embedding — bắt câu ĐỒNG NGHĨA trên raw source mà keyword
    trượt. Fail-soft embed như _vector_hits (thiếu key/embedding → [], keyword vẫn chạy)."""
    try:
        qvec = llm_client.call_with_budget(embed_text, llm_client.EMBED_TIMEOUT_S, question)
    except Exception:  # noqa: BLE001 — fail-soft: bỏ nhánh vector source
        return []
    candidates = [(s, s.embedding) for s in
                  db.query(SourceDocument).filter(SourceDocument.embedding.isnot(None)).all()]
    if not candidates:
        return []
    return [_source_tuple(s) for s in
            dense_rank(qvec, candidates, cosine=cosine_similarity, min_cosine=_VECTOR_MIN_COSINE)[:k]]


def _search_adapter() -> AIAdapter | None:
    """Hook để test inject AIAdapter scripted (offline); production trả None →
    facade tự dựng adapter thật theo config."""
    return None


@router.post("/search", response_model=SearchResponse)
def search(
    req: SearchRequest,
    db: Session = Depends(get_db),
    adapter: AIAdapter | None = Depends(_search_adapter),
):
    # Retrieval 2 lượt (18/07 — stopword list lớn): lượt 1 lọc bằng list vi+en đầy đủ
    # (precision — bớt evidence rác); KHÔNG hit nào mới thử lượt 2 với bộ tối thiểu cũ.
    # Bất biến: list lớn không bao giờ tạo refusal MỚI so với trước (demo đã rehearse) —
    # câu hỏi toàn từ đệm vẫn retrieve được y như hành vi cũ.
    kws = _keywords(req.question)
    hits = _retrieve(db, kws)
    if not hits:
        legacy = _keywords(req.question, stopwords.MIN_STOPWORDS)
        if set(legacy) != set(kws):
            hits = _retrieve(db, legacy)

    # DISP-29 hybrid: union keyword ∪ vector top-k (dedupe (quote,source_id) ở evidence-loop
    # dưới). SEARCH_VECTOR=off → bỏ hẳn nhánh vector = keyword thuần (zero regression).
    if SEARCH_VECTOR:
        hits = hits + _vector_hits(db, req.question)

    # Hybrid KHO DỮ LIỆU (18/07): union thêm RAW source — info có trong update mà KHÔNG thành
    # task/blocker/decision (vd "xin nghỉ khám răng") vẫn tra được. Keyword LUÔN chạy; vector
    # source khi SEARCH_VECTOR (bắt câu đồng nghĩa). Cùng shape → dedupe/refusal/compose dùng
    # chung nhánh dưới; đặt TRƯỚC "if not hits" để câu chỉ-có-trong-source không refuse oan.
    # KHÔNG nới fail-closed: source không đúng câu hỏi → compose vẫn từ chối (citation ⊆ evidence).
    hits = hits + _retrieve_sources(db, kws)
    if SEARCH_VECTOR:
        hits = hits + _vector_source_hits(db, req.question)

    if not hits:
        db.add(AuditLog(event="search_answered", detail=json.dumps(
            {"q": req.question, "author": req.author, "no_evidence": True})))
        db.commit()
        return SearchResponse(no_evidence=True, answer=NO_EVIDENCE_MESSAGE)

    # Mỗi hit → 1 evidence block có id ổn định (EV-i). Giữ map id → SourceCard để
    # sau CHỈ hiện source mà câu trả lời thực sự trích (used_ids).
    evidence: list[dict] = []
    cards_by_id: dict[str, SourceCard] = {}
    seen: set = set()
    # Dedupe THEO FACT (quote, title, owner) — BỎ source_id khỏi key (18/07-fix):
    #  · task + blocker cùng một câu chia sẻ quote+source nhưng KHÁC title → vẫn tách riêng
    #    (giữ record_title/owner/deadline của cả hai — proof "Hạn export danh sách volunteer?").
    #  · CÙNG một fact extract từ NHIỀU SourceDocument (seed/import lặp: "In standee" ×7 —
    #    trùng quote+title+owner, khác source_id) — key CŨ có sid nên KHÔNG gộp ⇒ evidence pack
    #    đầy quote trùng, "Tra cứu" chỉ hiện 1 record. Bỏ sid → gộp còn 1 block (sid đầu tiên thắng).
    for quote, sid, title, owner, deadline, attrs in hits:
        if (quote, title, owner) in seen:
            continue
        seen.add((quote, title, owner))
        ev_id = f"EV-{len(evidence)}"
        src = db.get(SourceDocument, sid) if sid else None
        stype = src.type if src else "unknown"
        created = str(src.created_at) if src else ""
        # DISP-27: record không có owner → dùng author của SourceDocument; vẫn không có → None
        owner_or_author = owner or (src.author if src else None) or None
        ev = {"id": ev_id, "quote": quote, "type": stype, "created_at": created,
              "record_title": title, "owner_or_author": owner_or_author, "deadline": deadline}
        # Answer tổng hợp (18/07): "vấn đề tồn tại bao lâu" = số ngày từ created_at của nguồn.
        if src and src.created_at:
            age = (datetime.now(timezone.utc) - src.created_at).days
            if age >= 0:
                ev["age_days"] = age
        ev.update(attrs)  # affected_work/depends_on/suggested_action/status/last_update (record)
        evidence.append(ev)
        cards_by_id[ev_id] = SourceCard(quote=quote, source_id=sid, type=stype, created_at=created,
                                        author=src.author if src else None,      # popup nguồn gốc
                                        content=src.content if src else None)     # toàn văn update

    # Fail-closed: compose lỗi (ProcessingFailure hay bất kỳ) → KHÔNG bịa câu trả lời,
    # hạ về no-evidence + câu từ chối cố định, không để endpoint 500. (Demo đã rehearse
    # nên cache thường hit; nhánh này bảo hiểm lúc provider chết live.)
    try:
        # budget LLM_SEARCH_TIMEOUT_S (review 18/07): provider treo → LlmTimeout rơi vào
        # nhánh fail-closed dưới, search trả refusal đúng nguyên văn thay vì treo request
        answer, used_ids, provider, request_id = llm_client.call_with_budget(
            compose_search_answer, llm_client.SEARCH_TIMEOUT_S,
            req.question, evidence, adapter=adapter,
            actor=req.author)  # DISP-24: attribution người hỏi vào calls.jsonl
    except Exception as exc:  # noqa: BLE001 — fail-closed có chủ đích, lý do ghi vào audit
        db.add(AuditLog(event="search_answered", detail=json.dumps(
            {"q": req.question, "author": req.author, "no_evidence": True,
             "provider": "error", "error": f"{type(exc).__name__}: {exc}"})))
        db.commit()
        return SearchResponse(no_evidence=True, answer=NO_EVIDENCE_MESSAGE)

    # answer=None: facade đã fail-closed (INSUFFICIENT_EVIDENCE hoặc citation ⊄ evidence).
    # Câu từ chối render từ NO_EVIDENCE_MESSAGE — provider/request_id vào AUDIT (không lộ
    # ra client vì đây là refusal, đồng nhất với nhánh no-hits).
    if answer is None:
        db.add(AuditLog(event="search_answered", detail=json.dumps(
            {"q": req.question, "author": req.author, "no_evidence": True,
             "provider": provider, "request_id": request_id})))
        db.commit()
        return SearchResponse(no_evidence=True, answer=NO_EVIDENCE_MESSAGE)

    # Citation-grounded: chỉ hiện source mà câu trả lời TRÍCH (used_ids ⊆ evidence do
    # facade bảo đảm). provider/request_id THẬT ra response + audit.
    # v1.3.0 inline citation: used_ids đã SẮP theo thứ tự số [1][2] (facade renumber) →
    # sources build theo used_ids để sources[n-1] khớp trích dẫn [n] trong answer.
    sources = [cards_by_id[uid] for uid in used_ids if uid in cards_by_id]
    db.add(AuditLog(event="search_answered", detail=json.dumps(
        {"q": req.question, "author": req.author, "hits": len(hits), "provider": provider,
         "request_id": request_id, "used_ids": used_ids})))
    db.commit()
    return SearchResponse(answer=answer, sources=sources,
                          provider=provider, request_id=request_id)
