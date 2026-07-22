"""Stopword list (app/data/) + keyword filter /search — offline, không DB, không LLM.

Chạy: PYTHONPATH=backend:. backend/.venv/bin/python -m pytest backend/tests/test_stopwords.py --noconftest -q
"""
import unicodedata

from app import stopwords
from app.routers.search import _keywords


def test_loaded_from_data_files_not_fallback():
    # list lớn phải load THẬT từ data/ (không rơi fallback im lặng) và bao trùm bộ tối thiểu
    assert len(stopwords.STOPWORDS) > 1000
    assert stopwords.MIN_STOPWORDS <= stopwords.STOPWORDS


def test_single_word_entries_only():
    # file vi có 1571/1942 entry nhiều từ — tokenizer tách whitespace nên phải bị loại lúc load
    assert all(" " not in w for w in stopwords.STOPWORDS)


def test_vietnamese_filler_filtered_content_kept():
    # "được"/"làm"/"trong" là stopword (đã probe file gốc); content words giữ nguyên thứ tự
    assert _keywords("Task được làm trong deadline chặn?") == ["task", "deadline", "chặn"]


def test_english_stopwords_filtered():
    assert _keywords("who should update the blocker") == ["update", "blocker"]


def test_nfd_question_still_filtered():
    # landmine NFC/NFD: câu hỏi gõ dạng NFD — stopword vẫn bị lọc, content vẫn giữ
    q = unicodedata.normalize("NFD", "được chặn")
    assert _keywords(q) == ["chặn"]


def test_legacy_pass_keeps_old_behaviour():
    # lượt 2 của retrieval (MIN_STOPWORDS) phải là SIÊU TẬP của lượt 1 — bảo đảm list lớn
    # không tạo refusal mới: từ đệm "được"/"làm" vẫn dùng được để match như trước 18/07
    q = "Task được làm trong deadline?"
    strict = _keywords(q)
    legacy = _keywords(q, stopwords.MIN_STOPWORDS)
    assert set(strict) <= set(legacy)
    assert {"được", "làm", "trong"} <= set(legacy)


def test_missing_data_falls_back_to_min(monkeypatch, tmp_path):
    monkeypatch.setattr(stopwords, "_DATA_DIR", tmp_path / "khong-ton-tai")
    assert stopwords.load_stopwords() == stopwords.MIN_STOPWORDS
