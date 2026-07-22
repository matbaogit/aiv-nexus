"""Evidence gate — owner: Đức. Bất biến KHÔNG BAO GIỜ CẮT (docs/TASKS/00_OVERVIEW.md).

Luật (docs/BA/01 §1 + §6 luật 2): `source_quote` của mọi fact AI trích ra phải là đoạn chữ
CÓ THẬT trong SourceDocument. Không trích được → KHÔNG được tạo record.

Fact bị loại không bị vứt đi: đẩy sang `missing_information[]` để người review nhìn thấy
và tự hỏi lại (docs/BA/01 §5). Im lặng bỏ qua là cách tệ nhất — người dùng tưởng máy không
thấy gì, thực ra máy thấy nhưng không chứng minh được.

So khớp:
- Chuẩn hoá NFC hai phía. Tiếng Việt có 2 cách mã hoá cùng một chữ ("ế" = U+1EBF hoặc
  e + U+0302 + U+0301). Nếu người dán text NFD mà model trả NFC thì `in` luôn False và
  MỌI blocker bị loại — lỗi này im lặng và giết demo.
- Gộp mọi chuỗi khoảng trắng thành 1 (model hay đổi xuống dòng / thụt đầu dòng).
- CÓ phân biệt hoa/thường: contract yêu cầu trích nguyên văn. Đổi hoa/thường là diễn giải
  lại nguồn. Nếu FPT trả về sai hoa/thường quá nhiều thì nới ở ĐÂY (một chỗ), kèm test.
- KHÔNG fuzzy match: nới tới mức đoán được thì model tự bịa được bằng chứng.

Chỉ chuẩn hoá để SO SÁNH. `SourceDocument.content` và `source_quote` vẫn lưu nguyên văn —
nguồn là bất biến, và FE highlight bằng cách tìm lại `source_quote` trong content.
"""
import re
import unicodedata

from .schemas import ExtractionResult

_WS = re.compile(r"\s+")


def normalize(s: str) -> str:
    """Dạng dùng để so khớp. KHÔNG dùng để lưu."""
    return _WS.sub(" ", unicodedata.normalize("NFC", s)).strip()


def quote_in_source(quote: str, content: str) -> bool:
    """`quote` có thật trong `content` không (sau chuẩn hoá NFC + khoảng trắng)."""
    q = normalize(quote)
    if not q:
        return False
    return q in normalize(content)


def filter_by_evidence(result: ExtractionResult, content: str) -> tuple[ExtractionResult, int]:
    """Bỏ mọi fact không trích được từ `content`.

    → (kết quả đã lọc, số fact bị loại). Fact bị loại chuyển thành 1 dòng trong
    `missing_information` để hiện ở Inbox.
    """
    kept: dict[str, list] = {}
    notes: list[str] = []

    for field, label in (("completed_items", "việc đã xong"),
                         ("tasks", "công việc"),
                         ("blockers", "vướng mắc"),
                         ("decisions", "quyết định")):
        keep, dropped = [], []
        for item in getattr(result, field):
            (keep if quote_in_source(item.source_quote, content) else dropped).append(item)
        kept[field] = keep
        notes += [f"Không đối chiếu được câu trích cho {label} “{i.title}” trong nội dung đã nhập"
                  f" — cần kiểm lại nguồn." for i in dropped]

    return result.model_copy(update={
        **kept,
        "missing_information": list(result.missing_information) + notes,
    }), len(notes)
