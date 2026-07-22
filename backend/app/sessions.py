"""Lịch sử phiên dùng THEO NGƯỜI ĐANG ĐĂNG NHẬP — v0 additive (roadmap: per-user thật).

Nguồn dữ liệu = `audit_log` (đã persist trong Postgres — KHÔNG tạo store mới, KHÔNG đổi
hợp đồng của ai). Gom event thành "phiên" theo khoảng nghỉ (idle gap) rồi gắn user đang
đăng nhập → JSON để lưu lịch sử + tra cứu khi mở rộng.

⚠️ GIỚI HẠN BIẾT TRƯỚC (auth hiện tại): login là DEMO 1 tài khoản dùng CHUNG — token là
   HMAC(secret, payload HẰNG), KHÔNG mang user id (app/auth.py). Nên v0 "user" = một khoá
   login DUY NHẤT (DEMO_LOGIN_EMAIL). Khi có auth per-user thật (roadmap), chỉ đổi ĐÚNG 1
   chỗ: hàm current_user() trả user id thật → lịch sử tự tách theo từng người, không phải
   sửa module này. Thiết kế "chờ sẵn" cho mở rộng đúng ý.

Thuần & test được (không I/O, không thời gian hiện tại) — router lo phần đăng nhập + ghi file.
"""
from __future__ import annotations

import hashlib
import json
from datetime import timedelta

DEFAULT_GAP_MIN = 30  # cách event trước > 30' coi như phiên mới


def _safe_json(raw: str):
    try:
        return json.loads(raw) if raw else {}
    except (ValueError, TypeError):
        return {"_raw": raw}


def _session_id(user: str, started_iso: str) -> str:
    # Ổn định (không random) → export lại cùng dữ liệu ra cùng id.
    return hashlib.sha256(f"{user}|{started_iso}".encode()).hexdigest()[:16]


def _finalize(bucket: dict, user: str) -> dict:
    start, last = bucket["_start"], bucket["_last"]
    return {
        "session_id": _session_id(user, start.isoformat()),
        "user": user,
        "started_at": str(start),
        "ended_at": str(last),
        "duration_s": round((last - start).total_seconds()),
        "event_count": len(bucket["events"]),
        "events": bucket["events"],
    }


def group_sessions(rows, user: str, gap_min: int = DEFAULT_GAP_MIN) -> list[dict]:
    """rows: audit_log ĐÃ sort created_at TĂNG DẦN → danh sách phiên của `user`.

    Phiên mới bắt đầu khi khoảng cách với event trước > gap_min phút.
    """
    gap = timedelta(minutes=gap_min)
    sessions: list[dict] = []
    cur: dict | None = None
    for r in rows:
        ts = r.created_at
        if cur is None or (ts - cur["_last"]) > gap:
            if cur is not None:
                sessions.append(_finalize(cur, user))
            cur = {"_start": ts, "_last": ts, "events": []}
        cur["_last"] = ts
        cur["events"].append({
            "id": str(r.id),
            "event": r.event,
            "actor": r.actor,
            "entity_type": r.entity_type,
            "entity_id": str(r.entity_id) if r.entity_id else None,
            "provider": r.provider,
            "created_at": str(ts),
            "detail": _safe_json(r.detail),
        })
    if cur is not None:
        sessions.append(_finalize(cur, user))
    return sessions
