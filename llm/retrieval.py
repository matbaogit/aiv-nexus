"""Hybrid Memory Search retrieval (DISP-26, owner Đông) — fusion THUẦN, KHÔNG query DB.

Sparse (Postgres FTS rank — Lâm) ⊕ dense (query-embed cosine vs record embedding) hợp nhất
bằng Reciprocal Rank Fusion. Backend (Đức) cấp `candidates` + `sparse_ranked` rồi map id
ngược lại record → evidence pack cho compose_search_answer (GIỮ NGUYÊN fail-closed citation
⊆ evidence + refusal). Không có state, không network, không DB ở đây → test offline bằng stub.

KHÔNG cross-encoder rerank: compose LLM đóng vai reader/rerank, đủ ở scale demo (DISP-26).
"""
from __future__ import annotations

from typing import Callable, Optional, Sequence

# Hằng RRF chuẩn (Cormack et al. 2009): k lớn làm mượt đóng góp của rank thấp, giảm việc
# một danh sách áp đảo chỉ vì xếp hạng 1. 60 là mặc định phổ biến, đủ tốt ở scale này.
RRF_K_DEFAULT = 60


def rrf_fuse(sparse_ranked: Sequence, dense_ranked: Sequence, *, k: int = RRF_K_DEFAULT) -> list:
    """Reciprocal Rank Fusion: score(id) = Σ_danh-sách 1/(k + rank), rank 1-based trong mỗi
    danh sách id đã xếp hạng. Trả list id giảm dần theo score fused.

    - id chỉ xuất hiện ở MỘT danh sách vẫn được tính (không cần giao nhau).
    - Tie-break ỔN ĐỊNH theo thứ tự xuất hiện đầu tiên (quét sparse trước, rồi dense) →
      kết quả deterministic, không phụ thuộc thứ tự dict.
    """
    scores: dict = {}
    first_seen: dict = {}
    order = 0
    for ranked in (sparse_ranked, dense_ranked):
        for rank, _id in enumerate(ranked, start=1):
            scores[_id] = scores.get(_id, 0.0) + 1.0 / (k + rank)
            if _id not in first_seen:
                first_seen[_id] = order
                order += 1
    return sorted(scores, key=lambda i: (-scores[i], first_seen[i]))


def dense_rank(
    query_vector: Sequence[float],
    candidates: Sequence,                    # [(id, embedding|None), ...]
    *,
    cosine: Optional[Callable] = None,
    min_cosine: float = 0.0,
) -> list:
    """Xếp hạng candidate theo cosine giảm dần với query_vector. THUẦN (không network/DB).

    - cosine mặc định llm.embedding.cosine_similarity (dot product — vector Gemini đã unit-norm).
    - Candidate embedding None → BỎ (record chưa backfill vector; DISP-25 lo phần seed). Không
      để None lọt vào dense → dense chỉ xếp hạng cái đo được, phần còn lại nhờ sparse gánh.
    - min_cosine (CR-DISP29-thr, 19/07): BỎ candidate có cosine < ngưỡng. Câu KHÔNG có record
      liên quan thì top-k toàn record RÁC (cosine ~mức nhiễu 0.44-0.47 đo trên demo) nhồi vào
      evidence → compose lẫn. Mặc định 0.0 = giữ nguyên hành vi cũ (caller không đặt thì không đổi).
    - Tie cosine giữ nguyên thứ tự candidate truyền vào (sort ổn định).
    """
    if cosine is None:
        from llm.embedding import cosine_similarity
        cosine = cosine_similarity
    scored = [(cid, cosine(query_vector, emb)) for cid, emb in candidates if emb is not None]
    if min_cosine > 0.0:
        scored = [pair for pair in scored if pair[1] >= min_cosine]
    scored.sort(key=lambda pair: pair[1], reverse=True)
    return [cid for cid, _ in scored]
