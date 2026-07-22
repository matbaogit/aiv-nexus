# llm/linking.py — PURE linking logic cho CR-015 §2/§3 (DISP-15): match blocker↔task,
# dedupe blocker, normalize + dedupe person/team mention. KHÔNG DB, KHÔNG mạng trực tiếp
# (embedding đi qua llm.embedding — cache-first, stub-inject được).
#
# HỢP ĐỒNG CHO DISP-12 (lớp backend/DB sẽ nối sau khi nền models.py chốt):
# - Backend CHỈ gọi các hàm này để ra quyết định link/merge/dedupe — mọi logic quyết định
#   nằm ở đây để test được 100% offline; backend chỉ làm phần ghi (transaction, audit).
# - Similarity là TÍN HIỆU gợi ý (enforce-schema-evidence-gates): mọi link/entity tạo ra
#   phải truy vết được mention nguồn (record id + field) — trách nhiệm GHI TRACE thuộc
#   lớp DB của DISP-12, không phải ở đây.
# - Lỗi embedding (ProcessingFailure/MissingCredentials) nổ lên từ llm.embedding —
#   backend bắt và fail-soft (record vẫn commit, link để trống, retry sau).
from __future__ import annotations

import unicodedata
from typing import Any, Optional

from llm.config import Config
from llm.embedding import cosine_similarity, embed_batch, embed_text, should_link

# Title xưng hô đứng đầu mention — so sánh sau khi lower + NFC.
_TITLES = {"anh", "chị", "em", "cô", "chú", "bác", "thầy", "bạn"}


def split_affected_work(value: str) -> list[str]:
    """Tách affected_work theo ';' (convention CR-012, khớp cách R02 đếm):
    strip từng phần, bỏ phần rỗng, giữ thứ tự. Chuẩn hoá NFC từng phần —
    landmine NFD/NFC tiếng Việt xử lý một lần ở biên."""
    if not value:
        return []
    parts = (unicodedata.normalize("NFC", p).strip() for p in value.split(";"))
    return [p for p in parts if p]


def match_affected_to_tasks(
    affected: list[str],
    tasks: list[tuple[Any, str, list[float]]],
    *,
    client=None,
    config: Config | None = None,
) -> list[tuple[str, Any, float]]:
    """CR-015 §2: match từng affected item với Task confirmed → [(item, task_id, sim)].

    tasks: list (task_id, title, vector) — vector do backend giữ sẵn.
    Mỗi affected item lấy TỐI ĐA một task (sim cao nhất); dưới ngưỡng → không ép cặp.
    """
    usable = [(tid, title, vec) for tid, title, vec in tasks if vec]
    if not affected or not usable:
        return []
    vectors = embed_batch(affected, client=client, config=config)  # cache-first
    pairs: list[tuple[str, Any, float]] = []
    for item, item_vec in zip(affected, vectors):
        best_id, best_sim = None, -1.0
        for task_id, _title, task_vec in usable:
            sim = cosine_similarity(item_vec, task_vec)
            if sim > best_sim:
                best_id, best_sim = task_id, sim
        if best_id is not None and should_link(best_sim, config=config):
            pairs.append((item, best_id, best_sim))
    return pairs


def match_task_to_blockers(
    task_vector: list[float],
    blockers: list[tuple[Any, list[str]]],
    *,
    client=None,
    config: Config | None = None,
    top_k: int = 3,
) -> list[tuple[Any, str, float]]:
    """Chiều NGƯỢC của match_affected_to_tasks (luồng demo Lead 18/07): task MỚI bóc từ
    tin nhắn ↔ blocker ĐANG MỞ trong kho → [(blocker_id, affected_item, sim)].

    blockers: list (blocker_id, affected_items). Mỗi blocker lấy TỐI ĐA một affected_item
    (sim cao nhất với title task); dưới ngưỡng should_link (CÙNG ngưỡng chiều xuôi) →
    không ép cặp. Sort sim giảm dần, cap top_k — tránh xâu chuỗi hàng loạt cặp sát ngưỡng.
    """
    if not task_vector or not blockers:
        return []
    # embed_batch cache-first trên item ĐÃ dedupe — N blocker chung item không tốn call lặp
    unique_items = list({item for _bid, items in blockers for item in items if item})
    if not unique_items:
        return []
    vectors = dict(zip(unique_items, embed_batch(unique_items, client=client, config=config)))
    matches: list[tuple[Any, str, float]] = []
    for blocker_id, items in blockers:
        best_item, best_sim = None, -1.0
        for item in items:
            vec = vectors.get(item)
            if not vec:
                continue
            sim = cosine_similarity(task_vector, vec)
            if sim > best_sim:
                best_item, best_sim = item, sim
        if best_item is not None and should_link(best_sim, config=config):
            matches.append((blocker_id, best_item, best_sim))
    matches.sort(key=lambda m: m[2], reverse=True)
    return matches[:top_k]


def normalize_mention(name: str) -> str:
    """NFC + strip + bỏ title xưng hô đứng đầu ('chị Hà' → 'Hà').

    Chỉ bỏ title khi phần còn lại ≥2 ký tự — 'Chị' đứng một mình là tên riêng,
    không bị cắt thành rỗng. Giữ nguyên hoa/thường phần tên."""
    normalized = unicodedata.normalize("NFC", name).strip()
    parts = normalized.split()
    if len(parts) >= 2 and parts[0].lower() in _TITLES:
        rest = " ".join(parts[1:])
        if len(rest) >= 2:
            return rest
    return normalized


def _norm_owner(value: Optional[str]) -> str:
    """Owner so sánh sau normalize; None/rỗng quy về '' (hai blocker cùng KHÔNG owner
    được coi là cùng owner — một bên có một bên không thì khác)."""
    return normalize_mention(value) if value else ""


def decide_person_dedupe(
    name: str,
    existing: list[tuple[Any, str, list[float]]],
    *,
    client=None,
    config: Config | None = None,
) -> Optional[Any]:
    """CR-015 §3: '(chị) Hà' có phải person đã có không? → id | None (None = tạo mới).

    existing: list (person_id, name, vector). Exact match SAU normalize thắng trước
    (0 call embedding); không có mới xét similarity ≥ threshold.
    """
    target = normalize_mention(name)
    for person_id, existing_name, _vec in existing:
        if normalize_mention(existing_name) == target:
            return person_id
    usable = [(pid, n, v) for pid, n, v in existing if v]
    if not usable:
        return None
    vector = embed_text(target, client=client, config=config)
    best_id, best_sim = None, -1.0
    for person_id, _name, existing_vec in usable:
        sim = cosine_similarity(vector, existing_vec)
        if sim > best_sim:
            best_id, best_sim = person_id, sim
    if best_id is not None and should_link(best_sim, config=config):
        return best_id
    return None


def decide_blocker_merge(
    new: dict,
    candidates: list[dict],
    *,
    client=None,
    config: Config | None = None,
) -> Optional[Any]:
    """CR-015 §2 (chống trùng): blocker mới có nên gộp vào blocker confirmed nào không?

    new: {title, dependency_owner_or_team|None}; candidates: mỗi dict cần
    {id, vector, dependency_owner_or_team|None}. Điều kiện gộp: sim ≥ threshold VÀ
    cùng owner sau normalize — khác owner thì KHÔNG merge dù text giống hệt
    (hai 'chờ duyệt' của hai team là hai chuyện). → candidate_id | None (None = tạo mới).
    """
    if not candidates:
        return None
    new_owner = _norm_owner(new.get("dependency_owner_or_team"))
    same_owner = [
        c for c in candidates
        if c.get("vector") and _norm_owner(c.get("dependency_owner_or_team")) == new_owner
    ]
    if not same_owner:
        return None
    vector = embed_text(new["title"], client=client, config=config)
    best_id, best_sim = None, -1.0
    for candidate in same_owner:
        sim = cosine_similarity(vector, candidate["vector"])
        if sim > best_sim:
            best_id, best_sim = candidate["id"], sim
    if best_id is not None and should_link(best_sim, config=config):
        return best_id
    return None


def merge_affected_work(old: str, new: str) -> str:
    """Gộp affected_work khi merge blocker: nối '; ', loại trùng sau strip/NFC,
    giữ thứ tự — phần cũ đứng trước phần mới."""
    seen: set[str] = set()
    merged: list[str] = []
    for item in split_affected_work(old) + split_affected_work(new):
        if item not in seen:
            seen.add(item)
            merged.append(item)
    return "; ".join(merged)
