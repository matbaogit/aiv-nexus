# DISP-15 — pure linking logic: match/dedupe/normalize, 100% offline qua stub.
# Mỗi hàm ≥1 ca dương + 1 ca âm.
from __future__ import annotations

import unicodedata

import pytest

from llm.embedding import DeterministicStubEmbedder
from llm.linking import (
    decide_blocker_merge,
    decide_person_dedupe,
    match_affected_to_tasks,
    merge_affected_work,
    normalize_mention,
    split_affected_work,
)


def _vec(stub: DeterministicStubEmbedder, text: str) -> list[float]:
    return stub.embed([text])[0]


# --- (a) split_affected_work -----------------------------------------------------


def test_split_strips_and_drops_empty_keeps_order():
    assert split_affected_work(" A; B ;; C ") == ["A", "B", "C"]


def test_split_empty_and_only_separators():
    assert split_affected_work("") == []
    assert split_affected_work(" ; ;; ") == []


# --- (b) match_affected_to_tasks -------------------------------------------------


def test_match_same_text_links_correct_task(adapter_env):
    stub = DeterministicStubEmbedder()
    tasks = [
        ("T1", "Mở đăng ký học viên", _vec(stub, "Mở đăng ký học viên")),
        ("T2", "Đưa tài liệu đi in", _vec(stub, "Đưa tài liệu đi in")),
    ]
    pairs = match_affected_to_tasks(
        ["Đưa tài liệu đi in", "Mở đăng ký học viên"], tasks, client=stub
    )
    assert [(item, task_id) for item, task_id, _ in pairs] == [
        ("Đưa tài liệu đi in", "T2"),
        ("Mở đăng ký học viên", "T1"),
    ]
    assert all(sim == pytest.approx(1.0) for _, _, sim in pairs)


def test_match_unrelated_text_produces_no_pair(adapter_env):
    stub = DeterministicStubEmbedder()
    tasks = [("T1", "Mở đăng ký học viên", _vec(stub, "Mở đăng ký học viên"))]
    pairs = match_affected_to_tasks(["một việc hoàn toàn khác"], tasks, client=stub)
    assert pairs == []  # dưới ngưỡng — không ép cặp


def test_match_skips_tasks_without_vector_and_empty_input(adapter_env):
    stub = DeterministicStubEmbedder()
    assert match_affected_to_tasks([], [("T1", "x", _vec(stub, "x"))], client=stub) == []
    assert match_affected_to_tasks(["x"], [("T1", "x", None)], client=stub) == []


# --- (c) normalize_mention -------------------------------------------------------


def test_normalize_strips_leading_title():
    assert normalize_mention("chị Hà") == "Hà"
    assert normalize_mention("  Bạn Minh ") == "Minh"
    assert normalize_mention("Hà") == "Hà"


def test_normalize_nfd_equals_nfc():
    nfd = unicodedata.normalize("NFD", "chị Hà")
    assert normalize_mention(nfd) == normalize_mention("chị Hà") == "Hà"


def test_normalize_keeps_title_as_standalone_name():
    assert normalize_mention("Chị") == "Chị"  # tên riêng, không cắt thành rỗng
    assert normalize_mention("chị H") == "chị H"  # phần còn lại <2 ký tự → giữ nguyên


# --- (d) decide_person_dedupe ----------------------------------------------------


def test_person_exact_normalized_match_wins_without_embedding(adapter_env):
    stub = DeterministicStubEmbedder()
    existing = [
        ("P1", "chị Hà", _vec(stub, "ai đó khác hẳn")),  # vector cố tình lệch
        ("P2", "Hà Anh", _vec(stub, "Hà Anh")),
    ]
    stub.calls.clear()
    assert decide_person_dedupe("Hà", existing, client=stub) == "P1"
    assert stub.calls == []  # exact thắng trước, 0 call embedding


def test_person_similarity_when_no_exact(adapter_env):
    stub = DeterministicStubEmbedder()
    existing = [("P9", "Hà nè", _vec(stub, "Hà"))]  # tên khác exact, vector trùng nghĩa
    assert decide_person_dedupe("chị Hà", existing, client=stub) == "P9"


def test_person_no_candidates_or_low_similarity_returns_none(adapter_env):
    stub = DeterministicStubEmbedder()
    assert decide_person_dedupe("Hà", [], client=stub) is None
    existing = [("P1", "Tùng", _vec(stub, "Tùng"))]
    assert decide_person_dedupe("Hà", existing, client=stub) is None


# --- (e) decide_blocker_merge ----------------------------------------------------


def test_blocker_same_text_same_owner_merges(adapter_env):
    stub = DeterministicStubEmbedder()
    new = {"title": "Chờ bảng giá gói tài trợ", "dependency_owner_or_team": "Kế toán"}
    candidates = [{
        "id": "B1",
        "vector": _vec(stub, "Chờ bảng giá gói tài trợ"),
        "dependency_owner_or_team": "chị Kế toán",  # normalize về cùng owner
    }]
    assert decide_blocker_merge(new, candidates, client=stub) == "B1"


def test_blocker_same_text_different_owner_never_merges(adapter_env):
    stub = DeterministicStubEmbedder()
    new = {"title": "Chờ duyệt ngân sách", "dependency_owner_or_team": "Kế toán"}
    candidates = [{
        "id": "B1",
        "vector": _vec(stub, "Chờ duyệt ngân sách"),  # text giống hệt
        "dependency_owner_or_team": "Đào tạo",        # nhưng khác owner
    }]
    assert decide_blocker_merge(new, candidates, client=stub) is None


def test_blocker_no_candidates_returns_none(adapter_env):
    assert decide_blocker_merge(
        {"title": "x", "dependency_owner_or_team": None}, [],
        client=DeterministicStubEmbedder(),
    ) is None


# --- (f) merge_affected_work -----------------------------------------------------


def test_merge_dedupes_and_keeps_old_order_first():
    assert merge_affected_work("A; B", "B; C") == "A; B; C"


def test_merge_handles_whitespace_and_empty_sides():
    assert merge_affected_work("A;  B ", "") == "A; B"
    assert merge_affected_work("", "C") == "C"

# --- (f) match_task_to_blockers (chiều ngược 18/07 tối) ---------------------------


def test_match_task_to_blockers_best_item_per_blocker_and_cap():
    from llm.linking import match_task_to_blockers

    stub = DeterministicStubEmbedder()
    tvec = _vec(stub, "Mở form đăng ký")
    blockers = [
        ("B1", ["Mở form đăng ký", "Chạy truyền thông"]),   # khớp item 1
        ("B2", ["một việc hoàn toàn khác"]),                 # dưới ngưỡng
        ("B3", []),                                          # rỗng → bỏ
    ]
    matches = match_task_to_blockers(tvec, blockers, client=stub)
    assert matches == [("B1", "Mở form đăng ký", pytest.approx(1.0))]

    # cap top_k: 5 blocker cùng khớp → chỉ giữ top_k
    many = [(f"B{i}", ["Mở form đăng ký"]) for i in range(5)]
    capped = match_task_to_blockers(tvec, many, client=stub, top_k=3)
    assert len(capped) == 3

    # input rỗng
    assert match_task_to_blockers([], blockers, client=stub) == []
    assert match_task_to_blockers(tvec, [], client=stub) == []
