"""CR-025 (DISP-CR025a) — projection THUẦN risk cards (evaluate output) → NotificationItem
candidate. KHÔNG chạm DB / routes / models: chỉ chiếu field, deterministic, test offline.

CHỈ high + at_risk được đẩy làm notification — watch là nền (không làm phiền). Hàm KHÔNG set
created_at/read: Đức nối vào notification_state (first_seen_at + read) ở tầng route.
"""

# Thứ tự đẩy notification: high trước at_risk. watch KHÔNG vào notification.
_PUSH_ORDER = {"high": 0, "at_risk": 1}


def notification_candidates(cards: list) -> list[dict]:
    """RiskCard (evaluate đã gộp 1 card/item + sort) → list dict candidate.

    - CHỈ level ∈ {high, at_risk} (watch loại).
    - Mỗi card → {id, level, title, source, link}; title = "<title> — <alert>" (tiếng người,
      deterministic — không AI).
    - `id` = "n:<item_kind>:<item_id>" — ổn định theo item, KHỚP contract FE (mock.ts) +
      URL `/notifications/{id}/read` (Đức) + key notification_state (Lâm). KHÁC `link.item_id`
      (uuid thô để deep-link Pulse). dedupe theo id → evaluate vốn 1 card/item, đây là LƯỚI AN TOÀN.
    - sort high trước at_risk; trong cùng level giữ thứ tự tương đối từ input (sort ổn định —
      evaluate đã xếp theo số rule/created_at/item_id).
    - KHÔNG set created_at/read: Đức lấy từ notification_state (first_seen_at + read).
    """
    out: list[dict] = []
    seen: set = set()
    for c in cards:
        if c.level not in _PUSH_ORDER:
            continue
        raw_id = str(c.item_id)
        nid = f"n:{c.item_kind}:{raw_id}"   # id notification namespaced (KHỚP FE mock.ts)
        if nid in seen:
            continue
        seen.add(nid)
        out.append({
            "id": nid,
            "level": c.level,
            "title": f"{c.title} — {c.alert}",
            "source": "rule_engine",
            "link": {"item_kind": c.item_kind, "item_id": raw_id},
        })
    out.sort(key=lambda n: _PUSH_ORDER[n["level"]])
    return out
