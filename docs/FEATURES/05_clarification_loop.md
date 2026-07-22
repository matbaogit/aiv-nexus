> ⚠️ **CUT theo CR-011 (17/07 tối)** — spec dưới KHÔNG còn hiệu lực, xem Δ trong [00_INDEX.md](00_INDEX.md).

# FEAT-05 — Clarification Loop (2 approve, capture zero-effect)

**Owner:** Lâm (BE) + Tú (UI S4) · **Phase:** P1 skeleton → P2 · **Ref:** WS-07 · CAP-009/010/011/016 · CR-006 · BA-D-007 · demo bước 7–10 (cảnh mạnh nhất demo)

## Mục tiêu
Hỏi lại đúng 1 câu cho item mơ hồ — với 2 chốt người: duyệt câu hỏi trước khi gửi, duyệt lần nữa trước khi áp vào state. Response nằm trên màn hình mà state **không nhúc nhích** cho tới approve #2.

## API (3 bước — CẤM gộp, test bắt buộc)
1. `POST /api/v1/clarifications {claim_id, question_text, actor}` — **approve #1**: reviewer đã sửa draft AI rồi mới gửi → `SENT_IN_APP` (CAP-009)
2. `POST /api/v1/clarifications/{id}/response {responder, text}` — capture (CAP-010): lưu `PENDING_REVIEW`, **zero projection effect** — gọi xong `state_version` KHÔNG đổi
3. `POST /api/v1/clarifications/{id}/apply {actor, expected_state_version, applied_value}` — **approve #2** (CAP-011): tạo ReviewEvent qua cơ chế FEAT-03 → claim NEEDS_CLARIFICATION → CONFIRMED/CORRECTED
- `GET /api/v1/clarifications` (CAP-016)

## State
`DRAFTED → REVIEWED → SENT_IN_APP → RESPONSE_PENDING_REVIEW → APPLIED | REJECTED`

## Vì sao 2 approve (nói được trước judge — BA-D-007)
Draft AI có thể hỏi ngớ ngẩn/sai người (chốt #1). Response là free text — *"25/8 hay 26/8 gì đó để chị check lại"* mà máy chộp 25/8 ghi thẳng vào là sai (chốt #2). Demo bước 9: câu trả lời hiện trên màn, mọi người đọc được, state chưa đổi — chỉ đổi khi người bấm.

## Acceptance
| Kiểm | Bằng |
|---|---|
| Gọi capture rồi DỪNG → rebuild projection không đổi (test bắt buộc file 04) | EVAL-010 |
| Draft AI editable trước gửi; AI fail → reviewer tự gõ câu hỏi (vẫn hợp lệ) | demo b7 fallback |
| Apply thiếu approve → 422; apply xong claim đổi state + state_version tăng | EVAL-006/010 |
| Response mơ hồ → reviewer sửa applied_value tại approve #2 | F-14 |

## DoD
Chạy trọn demo bước 7–10 trên UI với F-02 + F-14; test zero-effect trong CI; simulated responder lấy từ script fixture (không nhập tay lúc demo).
