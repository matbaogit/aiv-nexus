> ⚠️ **CUT theo CR-011 (17/07 tối)** — spec dưới KHÔNG còn hiệu lực, xem Δ trong [00_INDEX.md](00_INDEX.md).

# FEAT-06 — Projection & Current State

**Owner:** Đức · **Phase:** P1 · **Ref:** WS-08 · CAP-015/013 · EVAL-005/006 · demo bước 10 (S5)

## Mục tiêu
`CurrentOperationalItem` = ảnh chiếu deterministic từ event stream. Không phải bảng trạng thái sửa tay — là kết quả rebuild được, chứng minh được.

## API
- `GET /api/v1/state/current` → `{state_version, as_of_event_id, items[]}` (CAP-013 read-only)
- `POST /api/v1/state/rebuild` (nội bộ/harness — CAP-015): xoá projection, dựng lại từ toàn bộ ReviewEvent → **kết quả phải identical** (so checksum + state_version)

## Data
`CurrentOperationalItem(id, entity, fields{...}, status_flags[CONFIRMED|NEEDS_REVIEW|NEEDS_CLARIFICATION|CONFLICTING], evidence_refs[], state_version)`

## Luật chiếu
- Chỉ claim CONFIRMED/CORRECTED vào field values; PROPOSED/NEEDS_CLARIFICATION chỉ hiện cờ.
- Conflict UNRESOLVED → item gắn cờ `CONFLICTING`, giá trị tranh chấp **nằm ngoài** phần confirmed (F-07).
- DIFFERENT_SCOPE → 2 item riêng, không merge (F-06).
- `state_version` tăng đơn điệu theo event áp dụng thành công; mọi response đọc kèm version.

## Acceptance
| Kiểm | Bằng |
|---|---|
| Rebuild từ event stream → checksum identical với projection đang có | EVAL-006, test replay FEAT-03 |
| Correct 1 claim (F-08) → item đổi giá trị, version tăng, lịch sử event còn | EVAL-006, demo b4 |
| F-05/06/07 → projection đúng 3 kiểu outcome | EVAL-005 |
| Capture clarification (FEAT-05 b2) → projection KHÔNG đổi | EVAL-010 |

## DoD
Rebuild nằm trong smoke script; S5 hiện bảng + state_version; không code nào ghi thẳng CurrentOperationalItem ngoài CAP-015.
