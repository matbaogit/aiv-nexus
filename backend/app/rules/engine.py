"""Rule engine R01–R07 — owner: Lâm. Nguồn chuẩn: docs/BA/03_risk_rule_matrix.md + CR-013 (vênh thì CR-013 thắng).

Deterministic, KHÔNG AI, chỉ chạy trên record state='confirmed'. Precedence: item trúng
nhiều rule → mức cao nhất (high > at_risk > watch), giữ đủ danh sách rule đã match.

CR-013 (Nam khóa) so với bản skeleton R01–R06:
  - R01 áp cho MỌI loại blocker (trước chỉ external_dependency/approval — resource_access/capacity/partial tàng hình).
  - So hạn theo NGÀY, không theo giờ: R03 = hạn hôm nay/mai (chưa qua); R06 = hạn hôm nay hoặc đã qua;
    R07 (mới) = task quá hạn hẳn (< hôm nay) chưa done, kể cả KHÔNG blocker → high.
CR-016: id là UUID. Tiebreak sắp xếp theo created_at của record (matrix §3 mục 5), KHÔNG theo item_id
  (UUID ngẫu nhiên → thứ tự loạn). Shape RiskCard giữ NGUYÊN — explain composer bám field ai_explanation.
"""
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

STALE_DAYS = 3  # R04
VN_TZ = timezone(timedelta(hours=7))  # +07 — đồng bộ seed._TZ; "hôm nay" theo NGÀY VN, không UTC

LEVEL_ORDER = {"high": 3, "at_risk": 2, "watch": 1}


@dataclass
class RiskCard:
    level: str                      # watch | at_risk | high
    rules: list[str]                # tất cả rule match, vd ["R01","R02"]
    item_kind: str                  # task | blocker
    item_id: uuid.UUID              # CR-016: UUID (trước là int)
    title: str
    alert: str                      # nội dung theo matrix
    source_quote: str | None        # CR-031 [lam→duydong]: task NGƯỜI tạo tay không có trích dẫn — FE đã fail-soft (nút bằng chứng disable khi thiếu)
    suggested_action: str | None = None
    ai_explanation: str | None = None  # AI CHỈ được điền field này — không đụng level/alert
    # CR-024 (additive, không đổi field cũ): tham chiếu SỰ KIỆN TẠO để FE lọc Pulse theo
    # update Inbox gốc. Engine chỉ propagate id/thời điểm từ row (giữ engine KHÔNG chạm DB);
    # source_label người-đọc do tầng API điền (routers/pulse.py — cần lookup SourceDocument).
    source_id: uuid.UUID | None = None
    source_label: str | None = None    # BA-D-012: FE hiện label, KHÔNG hiện UUID
    created_at: str | None = None      # ISO — thời điểm tạo record (lọc/sort theo thời gian)
    # UI-UPGRADE A3d (additive): card blocker mang danh sách việc bị chặn ("; "-joined,
    # CR-012) để FE render chips — engine chỉ propagate từ row, không đổi field cũ.
    affected_work: str | None = None
    # IA 18/07 đêm (additive): bên giữ điều kiện chặn — FE prefill người nhận follow-up
    # (giảm thao tác tay theo tiêu chí tự động hóa). Chỉ card blocker có.
    dependency_owner_or_team: str | None = None
    # Fix hiển thị 18/07 chiều (additive): card thiếu owner làm UI tưởng task CHƯA GÁN dù
    # record đã gán (owner nằm ở confirmed_items, card không mang) + thiếu deadline làm FE
    # rơi nhãn mặc định "Chưa lên lịch" sai. Task: owner + deadline_text; blocker:
    # deadline_text (bên phụ trách đã có dependency_owner_or_team ở trên).
    owner: str | None = None
    deadline_text: str | None = None
    # Fix 18/07 tối (additive): FE types.ts đã khai created_days_ago (bắt buộc) cho filter
    # "Tạo hôm nay/hôm qua/tuần này" + sort "Tồn đọng" — BE chưa từng gửi ⇒ filter chết
    # (undefined === 0 luôn false). Số NGÀY VN từ sự kiện nguồn; tầng API điền cùng chỗ
    # created_at (routers/pulse.py fill_source_labels), engine không chạm DB.
    created_days_ago: int | None = None


def _vn_date(dt: datetime):
    """Ngày VN của một mốc deadline — vế còn lại của fix 359f8fe (vế `today` đã VN+07).
    PG session UTC trả datetime UTC-aware → `.date()` thô = ngày UTC, lệch 1 ngày với hạn
    rơi 00:00–06:59 VN. Aware → astimezone(+07); naive coi là giờ VN (đồng bộ cách xử lý now)."""
    return (dt.astimezone(VN_TZ) if dt.tzinfo else dt.replace(tzinfo=VN_TZ)).date()


def _deadline_display(dt) -> str | None:
    """Hạn hiển thị trên card = NGÀY cụ thể dd/mm (resolve từ deadline_at), KHÔNG chữ mơ hồ
    (Lead 18/07: bỏ 'đã quá hạn'/'tuần tới'/'lẽ ra hôm kia' — 'Hạn là ngày nào'). Trạng thái
    quá/gần hạn do rule R03/R06/R07 + màu FE tải; ô này chỉ là NGÀY. deadline_at rỗng → None
    (FE hiện 'Chưa lên lịch')."""
    return _vn_date(dt).strftime("%d/%m/%y") if dt else None


def _merge(cards: dict, key, level, rule, **kw):
    if key in cards:
        c = cards[key]
        c.rules.append(rule)
        if LEVEL_ORDER[level] > LEVEL_ORDER[c.level]:
            c.level = level
            c.alert = kw.get("alert", c.alert)
    else:
        cards[key] = RiskCard(level=level, rules=[rule], **kw)


def evaluate(confirmed_tasks: list, confirmed_blockers: list, now: datetime | None = None) -> list[RiskCard]:
    """Input: ORM rows (state='confirmed' — caller đảm bảo). Output: cards đã sort.

    So hạn theo NGÀY (CR-013 §2): quy deadline_at + 'hôm nay' về .date() rồi so, không so offset giờ —
    nếu không kết quả Pulse đổi theo giờ chạy demo.
    """
    now = now or datetime.now(VN_TZ)
    # "hôm nay" = NGÀY VN (khớp seed +07) bất kể now truyền vào là UTC hay +07 — nếu không,
    # gần ranh giới nửa đêm UTC/VN thì today lệch 1 ngày so seed → R03/R06/R07 sai. Naive coi là VN.
    # R04 vẫn dùng `now` gốc: trừ hai mốc tz-aware cho cùng delta dù biểu diễn ở tz nào (không đổi).
    _vn_now = now.astimezone(VN_TZ) if now.tzinfo else now.replace(tzinfo=VN_TZ)
    today = _vn_now.date()
    cards: dict = {}
    created_at_by_key: dict = {}  # (kind, id) -> created_at, để tiebreak sắp xếp theo matrix §3 mục 5
    # R01 mở rộng (Lead 18/07): title việc bị chặn (chuẩn hóa) -> blocker(s) chặn nó. Khớp theo
    # TITLE (mirror FE blockedByTask) để task bị chặn cũng nhả R01 at_risk, không lọt xuống watch.
    blocked_by_title: dict = {}

    for b in confirmed_blockers:
        created_at_by_key[("blocker", b.id)] = getattr(b, "created_at", None)
        n_affected = len([w for w in (b.affected_work or "").split(";") if w.strip()])
        for _w in (b.affected_work or "").split(";"):
            _wn = _w.strip().lower()
            if _wn:
                blocked_by_title.setdefault(_wn, []).append(b)
        common = dict(item_kind="blocker", item_id=b.id, title=b.title,
                      source_quote=b.source_quote, suggested_action=b.suggested_action,
                      # CR-024: propagate source_id (getattr — row test/cũ thiếu field vẫn chạy).
                      # created_at do tầng API điền từ SourceDocument.created_at (row task/blocker
                      # KHÔNG có cột này — Đức 08d5776/CR.md).
                      source_id=getattr(b, "source_id", None),
                      affected_work=b.affected_work,  # A3d: FE render chips việc bị chặn
                      dependency_owner_or_team=b.dependency_owner_or_team,  # prefill follow-up
                      deadline_text=_deadline_display(getattr(b, "deadline_at", None)))  # HẠN = ngày dd/mm
        # R01 — CR-013 §1: MỌI loại blocker đang chặn → ít nhất At Risk.
        _merge(cards, ("b", b.id), "at_risk", "R01",
               alert=f"Công việc đang chờ {b.dependency_owner_or_team or 'bên phụ trách'}", **common)
        # R02 — chặn >=2 work item → High.
        if n_affected >= 2:
            _merge(cards, ("b", b.id), "high", "R02",
                   alert=f"Một việc đang chặn {n_affected} công việc khác", **common)
        # R06 — CR-013 §2: hạn blocker hôm nay hoặc đã qua → High.
        if b.deadline_at and _vn_date(b.deadline_at) <= today:
            _merge(cards, ("b", b.id), "high", "R06", alert="Cần xử lý ngay", **common)

    for t in confirmed_tasks:
        created_at_by_key[("task", t.id)] = getattr(t, "created_at", None)
        common = dict(item_kind="task", item_id=t.id, title=t.title,
                      source_quote=t.source_quote, suggested_action=None,
                      # CR-024: chỉ source_id; created_at do API điền từ SourceDocument (row task
                      # KHÔNG có cột created_at — Đức 08d5776/CR.md).
                      source_id=getattr(t, "source_id", None),
                      owner=t.owner,  # card phải nói AI PHỤ TRÁCH — không thì UI tưởng chưa gán
                      deadline_text=_deadline_display(t.deadline_at))  # HẠN = ngày dd/mm (không chữ mơ hồ)
        undone = t.status != "done"
        d = _vn_date(t.deadline_at) if t.deadline_at else None
        # R01 mở rộng (Lead 18/07 — CR sửa ma trận): task ĐANG BỊ CHẶN (title khớp affected_work
        # của blocker nào đó) → at_risk. Mức cao nhất thắng nên đè watch (R04/R05). Card blocker
        # vẫn giữ R01 riêng — quan hệ 2 chiều. Không đụng contract/shape.
        _blk = blocked_by_title.get(t.title.strip().lower())
        if _blk:
            _dep = _blk[0].dependency_owner_or_team
            _merge(cards, ("t", t.id), "at_risk", "R01",
                   alert=f"Đang chờ {_dep}" if _dep else "Đang bị chặn bởi vướng mắc khác", **common)
        # R03 — CR-013 §2: chưa done, hạn hôm nay/mai (chưa qua) → At Risk.
        if undone and d is not None and today <= d <= today + timedelta(days=1):
            _merge(cards, ("t", t.id), "at_risk", "R03", alert="Sắp tới hạn nhưng chưa xong", **common)
        # R07 — CR-013 §3 (mới): chưa done, hạn ĐÃ QUA hẳn (< hôm nay), kể cả không blocker → High.
        if undone and d is not None and d < today:
            _merge(cards, ("t", t.id), "high", "R07", alert="Đã quá hạn, chưa có báo cáo hoàn thành", **common)
        # R04 — không cập nhật > 3 ngày → Watch.
        if undone and t.last_update_at and (now - t.last_update_at) > timedelta(days=STALE_DAYS):
            _merge(cards, ("t", t.id), "watch", "R04", alert="Chưa có cập nhật gần đây", **common)
        # R05 — thiếu owner hoặc hạn → Watch.
        if not t.owner or not (t.deadline_at or t.deadline_text):
            _merge(cards, ("t", t.id), "watch", "R05", alert="Chưa rõ ai làm hoặc hạn khi nào", **common)

    _floor = datetime.min.replace(tzinfo=timezone.utc)
    return sorted(
        cards.values(),
        key=lambda c: (
            -LEVEL_ORDER[c.level],                                   # high → at_risk → watch
            -len(c.rules),                                           # trúng nhiều rule hơn lên trước
            created_at_by_key.get((c.item_kind, c.item_id)) or _floor,  # cũ hơn lên trước (matrix §3 mục 5)
            str(c.item_id),                                          # chốt tổng-thứ-tự ổn định
        ),
    )
