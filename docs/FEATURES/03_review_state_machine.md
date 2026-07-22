> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-03 — Review & Approval State Machine

**Owner:** Lâm · **Phase:** P1 · **Ref:** WS-05 · CAP-006/007 · authority matrix BA-D-011 · EVAL-006/010 · demo bước 3–5

## Mục tiêu
Mọi thay đổi trạng thái đi qua MỘT cửa: `ReviewEvent` append-only. Đây chính là "human approval" của hệ thống — AI không tạo được event (chặn ở tầng code, không phải quy ước).

## API
- `POST /api/v1/claims/{id}/events` body: `{action, actor, expected_state_version, payload?}`
  - `CONFIRM` · `CORRECT {new_value}` (append — claim gốc không đổi, lịch sử giữ vĩnh viễn) · `REJECT` · `REQUEST_CLARIFICATION {reason}` (hành động review, *không phải* approval)
  - `expected_state_version` lệch hiện tại → **409**, không event (optimistic concurrency)
  - actor sai thẩm quyền theo matrix → **403 `AUTH_REJECTED`**, không event
- `GET /api/v1/claims/{id}/events` — audit trail đầy đủ (CAP-007)

## Transition (file 03 §4 — đủ, không thêm)
```
PROPOSED ──CONFIRM──► CONFIRMED          PROPOSED ──REJECT──► REJECTED (giữ, không xoá)
PROPOSED ──CORRECT──► CORRECTED          PROPOSED ──REQUEST_CLARIFICATION──► NEEDS_CLARIFICATION
NEEDS_CLARIFICATION ──(FEAT-05 apply)──► CONFIRMED/CORRECTED
```
Mọi transition khác → 422 `INVALID_TRANSITION`. Mỗi event ghi `(actor, action, target, old→new, timestamp, event_key)`.

## Authority matrix (BA-D-011 — enforce trong code)
Ops Lead confirm được: PROGRESS/OWNER/DEADLINE/STATUS/BLOCKER_SIGNAL/DEPENDENCY. **`DECISION`: chỉ ghi nhận "ai đã quyết + nguồn"** — confirm nghĩa là "đúng là chị X đã quyết, biên bản 3/7", không phải "quyết định này đúng".

## Acceptance
| Kiểm | Bằng |
|---|---|
| Correct đổi projection/Pulse, claim gốc còn nguyên | EVAL-006, F-08, demo b4 |
| Invalid transition / sai version / sai thẩm quyền → từ chối, KHÔNG event | test âm (bắt buộc) |
| Duplicate event (cùng event_key) → no-op | test âm |
| Replay toàn bộ event stream → cùng projection | test âm + CAP-015 |
| 2 request đồng thời cùng claim → 1 thắng, 1 nhận 409 | test âm |

## DoD
4 nhóm test âm xanh; event log hiện trên UI S2 (demo b3 "PROPOSED→CONFIRMED"); không đường ghi state nào ngoài endpoint này (+ CAP-008/011 dùng chung cơ chế).
