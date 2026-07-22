"""Resolver TỐI THIỂU deadline_text → deadline_at (CR-027 — đảo defer CÓ ĐIỀU KIỆN, 18/07).

CHỈ parse ngày TƯỜNG MINH dạng dd/mm hoặc dd/mm/yyyy (chấp nhận cả '-'), ví dụ "19/7",
"trước 25/8", "hạn 19/7/2026". KHÔNG BAO GIỜ đoán mốc tương đối ("mai", "thứ 6 tuần sau",
"cuối tháng") — đoán sai làm R06 "Cần xử lý ngay" bắn oan, nguy hiểm hơn thiếu (cùng triết lý
no-threshold của search/merge). Không parse được → None = hành vi cũ (rule im lặng; parser
đầy đủ tiếng Việt vẫn là roadmap).

Neo theo docs/BA/03 §5: thiếu năm → lấy năm NGÀY NGUỒN (anchor); nếu ngày ra sớm hơn nguồn
>180 ngày → +1 năm (deadline trong update luôn là tương lai gần — "5/1" viết hồi tháng 12
nghĩa là tháng 1 năm sau). Giờ đặt 12:00 +07: rule so theo NGÀY VN (`_vn_date`), giữa trưa
né mọi biên nửa đêm UTC/VN.
"""
import re
from datetime import datetime, timedelta

from .rules.engine import VN_TZ

# (?<!\d) / (?!\d) chặn khớp giữa chuỗi số dài hơn — "Q3/2025" không được thành 3 tháng 20.
_RX = re.compile(r"(?<!\d)(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?(?!\d)")


def resolve_deadline(text: str | None, anchor: datetime) -> datetime | None:
    """deadline_text + ngày nguồn (anchor, aware hoặc naive-coi-là-VN) → datetime 12:00 +07,
    hoặc None khi không có ngày tường minh / ngày không hợp lệ."""
    if not text:
        return None
    m = _RX.search(text)
    if not m:
        return None
    day, month, y = int(m.group(1)), int(m.group(2)), m.group(3)
    anchor_vn = anchor.astimezone(VN_TZ) if anchor.tzinfo else anchor.replace(tzinfo=VN_TZ)
    year = int(y) if y and len(y) == 4 else (2000 + int(y)) if y else anchor_vn.year
    try:
        dt = datetime(year, month, day, 12, 0, tzinfo=VN_TZ)
    except ValueError:  # 32/13, 30/2… — không phải ngày thật → như không parse được
        return None
    if not y and (anchor_vn - dt) > timedelta(days=180):
        try:
            dt = dt.replace(year=year + 1)
        except ValueError:  # 29/2 sang năm không nhuận
            return None
    return dt
