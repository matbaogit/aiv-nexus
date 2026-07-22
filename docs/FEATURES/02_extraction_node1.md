> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-02 — Claim Extraction (LLM Node 1)

**Owner:** Duy Đông (prompt/schema) + Đức (orchestrate/persist) · **Phase:** P1 stub → P2 live · **Ref:** WS-04 · CAP-003/004/012 · EVAL-001/002 · demo bước 2

## Mục tiêu
Trích **typed ObservedClaim** từ free text tiếng Việt, mỗi claim kèm evidence span. AI chỉ ĐỀ XUẤT — không claim nào thành sự thật khi chưa human confirm.

## API
- `POST /api/v1/extractions {import_run_id}` → `{extraction_run_id, proposed_count, invalid_count}` (sync; client **đọc kết quả qua `GET /claims`** — read-back, không dùng trực tiếp response LLM)

## Data
`ObservedClaim(id, source_id, claim_type, fields{...}, evidence_span{start,end,quote}, status=PROPOSED, unknown_fields[], extraction_run_id, prompt_version, model_id)`
7 claim_type (BA-D-011): `PROGRESS · OWNER · DEADLINE · STATUS · BLOCKER_SIGNAL · DEPENDENCY · DECISION`.

## Luồng
1. Orchestrator gọi Node 1 qua **FEAT-11 adapter** (structured output JSON schema) từng source.
2. CAP-004 validate: đúng schema? span có thật trong nguồn? → INVALID/UNSUPPORTED **vẫn persist** (audit) nhưng không bao giờ hiện như claim thường.
3. CAP-012 persist idempotent theo `(source_id, source_version, prompt_version, claim_hash)` — chạy lại không nhân đôi.

## Luật trích xuất (prompt phải enforce)
- Thiếu field → `null` + ghi vào `unknown_fields[]`, **không đoán** (F-02 → claim thành ứng viên clarification).
- Ngày tương đối ("thứ 6 tuần sau") → neo theo `reporting_period` của manifest (F-13).
- Span phải là đoạn nguyên văn trong nguồn — validator so chuỗi thật.

## Acceptance
| Kiểm | Bằng |
|---|---|
| F-01: 3 claim đúng type, đúng span | EVAL-001 |
| F-02: field thiếu → null + unknown_fields, không bịa | EVAL-002 |
| Chạy lại extraction cùng input → không claim trùng | idempotency test |
| P1: stub extractor (đọc ground truth claims.json) chạy xuyên pipeline | smoke gate P1 |

## Cấm
Node 1 không được: gọi API WRITE, tự confirm, gộp 2 nguồn thành 1 claim, sửa chữ trong quote.

## DoD
EVAL-001/002 pass từ harness trên fixture thật (P2); stub mode bật/tắt bằng env (P1); mọi run ghi `prompt_version + model_id`.
