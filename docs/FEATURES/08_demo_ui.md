> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-08 — Demo UI 7 surface

**Owner:** Tú · **Phase:** P0 mock → P3 hoàn thiện · **Ref:** WS-11 · file 06 §1–2 · BA-D-012 · LD-D-007

## Mục tiêu
Đúng 7 surface phục vụ 14 bước demo — mọi polish ngoài danh sách là CUT (LD-D-003). Production build (không dev server), port 8101.

## Surface ↔ API ↔ demo
| Surface | Gọi | Demo bước | Trạng thái phải xử lý |
|---|---|---|---|
| S1 Intake | POST /imports · GET /sources | 1 | loading, lỗi import (→ nút reset), count+hash |
| S2 Extraction review | GET /claims · POST /claims/{id}/events | 2–5 | source↔claim side-by-side, **highlight đúng span**, empty (chưa extract), badge 3 nhãn |
| S3 Assessment | GET /assessments · POST /conflicts/{id}/resolve | 6 | badge Candidate, uncertainty, conflict side-by-side (bản đơn giản nếu cắt h30) |
| S4 Clarification | 3 endpoint FEAT-05 | 7–10 | draft editable, response hiện + state KHÔNG đổi (cảnh chốt), 2 nút approve tách bạch |
| S5 Current state | GET /state/current | 10 | bảng item + state_version, cờ CONFLICTING |
| S6 Pulse | POST /pulse/generate · GET /pulse/latest | 11–14 | 4 mục đúng thứ tự, citation click về span, regenerate |
| S7 Metric strip | GET /eval/runs/{id} | 13 | panel trong S6 được; cắt h30 → nút mở file export |

## Wording (BA-D-012 — Phượng có quyền chốt tới freeze h34)
Nhãn: `Đã xác nhận / Cần xem lại / Cần làm rõ`. 4 tên mục Pulse theo CR-010. **Cấm trên UI:** projection, claim, idempotent, DerivedAssessment, state_version(hiện dạng "phiên bản"), span, INSUFFICIENT_EVIDENCE (dùng "chưa đủ căn cứ") và mọi mã kỹ thuật. Field null → "—" + nhãn "Cần làm rõ", không undefined/NaN.

## Badge cached (LD-D-007 — điều kiện được PHÉP dùng fallback)
Khi backend serve cached: badge "resilience mode" nhìn thấy rõ, không giấu. Cache miss → hiện lỗi rõ ràng, không silently đổi nội dung.

## Acceptance
- Đi trọn 14 bước không rời 7 surface; mọi data từ read-back API (cấm mock khi demo; stub fixture-backed ở P1 OK).
- Citation click từ Pulse mở đúng đoạn nguồn highlight.
- 3 nhãn + 4 tên mục đúng từng chữ bản Phượng giao.

## DoD
Production build sau Traefik; đạt 2 rehearsal <3 phút; freeze h34, sau đó chỉ sửa blocker.
