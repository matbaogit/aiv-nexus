# DISP-26 — hybrid retrieval (Đông): RRF fusion + dense cosine THUẦN + facade.hybrid_retrieve.
# 100% offline: rrf_fuse/dense_rank không network/DB; hybrid_retrieve stub embed qua monkeypatch.
from __future__ import annotations

import llm.embedding
from llm.adapter.facade import hybrid_retrieve
from llm.retrieval import dense_rank, rrf_fuse


# ---------- rrf_fuse ----------

def test_rrf_fuse_orders_by_reciprocal_rank():
    # sparse=[a,b,c], dense=[c,a,d]; k=60.
    # a=1/61+1/62=.032522  c=1/63+1/61=.032266  b=1/62=.016129  d=1/63=.015873
    assert rrf_fuse(["a", "b", "c"], ["c", "a", "d"], k=60) == ["a", "c", "b", "d"]


def test_rrf_fuse_counts_id_in_single_list():
    # id chỉ ở 1 danh sách vẫn được tính, không cần giao nhau
    assert rrf_fuse(["x"], ["y"], k=60) == ["x", "y"]  # tie → tie-break: x (sparse) trước


def test_rrf_fuse_stable_tiebreak_sparse_first():
    # cùng score → id gặp trước (quét sparse trước dense) đứng trước
    fused = rrf_fuse(["a", "b"], ["b", "a"], k=60)
    assert fused == ["a", "b"]  # a,b cùng score; a xuất hiện đầu tiên (sparse rank1)


def test_rrf_fuse_empty_dense_is_sparse_order():
    assert rrf_fuse(["a", "b", "c"], [], k=60) == ["a", "b", "c"]


# ---------- dense_rank ----------

def _cos(a, b):  # cosine đơn giản cho test (vector đơn vị → dot product)
    return sum(x * y for x, y in zip(a, b))


def test_dense_rank_orders_by_cosine_desc():
    cands = [("t1", [1.0, 0.0]), ("t2", [0.0, 1.0]), ("t3", [0.7071, 0.7071])]
    # query [1,0]: cos t1=1, t3=.7071, t2=0
    assert dense_rank([1.0, 0.0], cands, cosine=_cos) == ["t1", "t3", "t2"]


def test_dense_rank_skips_none_embedding():
    cands = [("t1", [1.0, 0.0]), ("t2", None), ("t3", [0.9, 0.1])]
    ranked = dense_rank([1.0, 0.0], cands, cosine=_cos)
    assert ranked == ["t1", "t3"]  # t2 (embedding None) bị loại khỏi dense


def test_dense_rank_default_cosine_is_pure_dot_product():
    # cosine mặc định = llm.embedding.cosine_similarity (không network) — vector unit-norm
    cands = [("a", [1.0, 0.0]), ("b", [0.0, 1.0])]
    assert dense_rank([1.0, 0.0], cands) == ["a", "b"]


# ---------- facade.hybrid_retrieve ----------

def test_hybrid_retrieve_fuses_dense_and_sparse(monkeypatch):
    monkeypatch.setattr(llm.embedding, "embed_text", lambda q, **kw: [1.0, 0.0])
    candidates = [("t1", [1.0, 0.0]), ("t2", [0.0, 1.0]), ("t3", [0.7071, 0.7071])]
    sparse = ["t2", "t3", "t1"]           # FTS thứ tự khác dense
    # dense=[t1,t3,t2]; RRF: t1=1/63+1/61, t2=1/61+1/63 (tie t1), t3=1/62+1/62 (thấp hơn)
    # tie t1/t2 → tie-break first-seen (sparse trước): t2 (rank1 sparse) trước t1
    fused = hybrid_retrieve("câu đồng nghĩa", candidates, sparse, top_k=3)
    assert fused == ["t2", "t1", "t3"]


def test_hybrid_retrieve_dense_failsoft_to_sparse(monkeypatch):
    def _boom(q, **kw):
        raise RuntimeError("gemini down / thiếu key")

    monkeypatch.setattr(llm.embedding, "embed_text", _boom)
    candidates = [("t1", [1.0, 0.0])]
    sparse = ["t2", "t1", "t3"]
    # embed lỗi → dense rỗng → RRF = thứ tự sparse (search vẫn chạy, không nổ)
    assert hybrid_retrieve("q", candidates, sparse, top_k=8) == ["t2", "t1", "t3"]


def test_hybrid_retrieve_truncates_to_top_k(monkeypatch):
    monkeypatch.setattr(llm.embedding, "embed_text", lambda q, **kw: [1.0, 0.0])
    candidates = [(f"t{i}", [1.0, 0.0]) for i in range(10)]
    sparse = [f"t{i}" for i in range(10)]
    fused = hybrid_retrieve("q", candidates, sparse, top_k=3)
    assert len(fused) == 3
