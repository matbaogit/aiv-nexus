"""Stopword tiếng Việt + tiếng Anh cho retrieval /search — load từ file data/ (tham chiếu
file, không inline: tổng ~3.2k dòng).

Nguồn (clone 18/07, giữ nguyên nội dung gốc trong data/):
- data/stopwords_vi.txt — github.com/stopwords/vietnamese-stopwords
- data/stopwords_en.txt — github.com/stopwords-iso/stopwords-en

Chỉ giữ entry MỘT TỪ: tokenizer của search tách theo whitespace nên cụm như "bởi vì"
không bao giờ khớp 1 token (file vi có 1571/1942 entry nhiều từ — bỏ lúc load).
Mỗi entry đi qua normalize() CHUNG với evidence gate — cùng một chỗ sửa landmine NFC/NFD.

Fail-soft: image build thiếu data/ → dùng MIN_STOPWORDS, log warning, search chạy như cũ —
không được vỡ endpoint vì 1 file txt.
"""
import logging
from pathlib import Path

from .evidence import normalize

logger = logging.getLogger(__name__)

# Bộ tối thiểu (nguyên bản inline của search.py trước 18/07). Hai vai trò:
# 1) fallback khi thiếu file data; 2) "lượt 2" của retrieval 2 lượt trong search.py —
# bảo đảm list lớn chỉ THÊM precision, không tạo refusal mới so với demo đã rehearse.
MIN_STOPWORDS = frozenset(
    {"the", "is", "what", "why", "who", "did", "we", "về", "là", "gì", "ai", "sao"})

_DATA_DIR = Path(__file__).parent / "data"


def _load(filename: str) -> frozenset:
    words = set()
    for line in (_DATA_DIR / filename).read_text(encoding="utf-8").splitlines():
        w = normalize(line).lower()
        if w and " " not in w:
            words.add(w)
    return frozenset(words)


def load_stopwords() -> frozenset:
    try:
        return _load("stopwords_vi.txt") | _load("stopwords_en.txt") | MIN_STOPWORDS
    except OSError as exc:
        logger.warning("stopword data thiếu (%s) — dùng bộ tối thiểu MIN_STOPWORDS", exc)
        return MIN_STOPWORDS


STOPWORDS = load_stopwords()
