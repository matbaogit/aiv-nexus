> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-01 — Import & Source (immutable, idempotent)

**Owner:** Đức · **Phase:** P1 · **Ref:** WS-03 · CAP-001/002 · F-09 · EVAL-007 · demo bước 1

## Mục tiêu
Nạp fixture pack versioned thành `SourceDocument` bất biến + `ImportRun` có kiểm chứng. Đây là cửa duy nhất dữ liệu vào hệ thống.

## API
- `POST /api/v1/imports {fixture_version: "v1"}` → `{import_run_id, status, source_count, content_hash}`
- `GET /api/v1/sources` / `GET /api/v1/sources/{id}` → nguyên văn + metadata (không bao giờ trả bản đã sửa)

## Data (file 03)
`SourceDocument(id, fixture_version, filename, content_text, content_hash, imported_at)` — **không có UPDATE/DELETE**, không có nút xoá.
`ImportRun(id, fixture_version, pack_hash, status: IMPORTED|DUPLICATE_NOOP|FAILED, source_count)`.

## Luồng
1. Đọc `fixtures/v1/` theo `manifest.yaml` (danh sách file + checksum + `reporting_period`).
2. Idempotency key = `(fixture_version, pack_content_hash)`: trùng → `DUPLICATE_NOOP`, **count không đổi, không ghi thêm dòng nào** (F-09).
3. Ghi SourceDocument + ImportRun trong 1 transaction; fail giữa chừng → rollback sạch, status FAILED.

## Acceptance
| Kiểm | Bằng |
|---|---|
| Import v1 lần 1 → đủ 19 source, hash khớp manifest | EVAL-007 / smoke |
| Import lại đúng pack → DUPLICATE_NOOP, count không đổi | F-09, EVAL-007 |
| `GET /sources/{id}` trả nguyên văn — hash so khớp | EVAL-006 (hash bất biến) |
| Import lỗi giữa chừng → không có source lẻ | unit test rollback |

## Cấm / edge
- Cấm mọi endpoint sửa/xoá source. Cấm normalize nội dung khi lưu (giữ nguyên typo — F-13 là chủ ý).
- Fixture nằm local trong repo → không có failure mạng; lỗi thì `POST /demo/reset` + import lại <10s (fallback demo bước 1).

## DoD
Smoke script chạy import → đọc lại count+hash trên UI S1; unit test DUPLICATE_NOOP; nằm trong `smoke_e2e.sh` gate P1.
