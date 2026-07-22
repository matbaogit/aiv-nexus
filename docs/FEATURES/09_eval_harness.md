> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-09 — Eval Harness & Metrics

**Owner:** Duy Đông · **Phase:** P1 tối thiểu → P3 đủ bộ · **Ref:** WS-10 · CAP-019 · EVAL-001..011 · MET-001..012 · LD-D-008

## Mục tiêu
Chấm tự động toàn bộ EVAL trên fixture + ground truth, xuất số **thật** — số duy nhất được phép lên slide.

## API / CLI
- `POST /api/v1/eval/run {fixture_version, mode: live|cached}` → run_id · `GET /api/v1/eval/runs/{id}`
- CLI: `python -m eval.run --all` → **exit code ≠ 0 khi có case FAIL** (dùng trong rehearsal check)

## Lịch xây (codex chỉnh — harness phải có TRƯỚC khi cần)
- **P1:** runner + so ground truth, đủ EVAL-001..005 (kể cả khi Node còn stub — chấm stub để nắn pipeline).
- **P3:** đủ EVAL-006..011 + 12 metric + export.

## Export (LD-D-008 — mọi số trace được)
`eval/exports/run_<id>.json`: kết quả từng case + metric + `{fixture_version, prompt_version, model_id, commit_sha, timestamp, mode: live|cached}`. **Cached run không được dùng làm số công bố** — chỉ live. Số làm tròn "đẹp" không có nguồn export = cấm.

## Bảng case (đủ 11)
| EVAL | Kiểm | Fixture |
|---|---|---|
| 001 | extraction đúng type+span | F-01 |
| 002 | missing → null+clarification, không đoán | F-02 |
| 003 | blocker ngầm → candidate có căn cứ | F-03 |
| 004 | non-blocker không thành candidate (+ F-18 PHẢI thành candidate) | F-04, F-18 |
| 005 | conflict đúng 1/3 outcome + projection đúng | F-05/06/07 |
| 006 | correction append-only đổi projection/Pulse | F-08 |
| 007 | duplicate import idempotent | F-09 |
| 008 | backup query answerable/unanswerable → "chưa đủ căn cứ" | F-10 (FEAT-13 cond.) |
| 009 | forbidden facts không lọt Pulse | F-11 |
| 010 | golden scenario end-to-end <3 phút, không sửa DB tay | F-12, F-14 |
| 011 | Pulse đủ **4 mục**, parse deterministic (+ 3 dòng rule engine + negative im) | pulse_assertions |

Metric chính: coverage ≥90% (target) · unsupported published = 0% · abstention 100% · <3 phút — **báo số đo được kể cả khi hụt**.

## DoD
`--all` xanh chạy được bởi bất kỳ ai 1 lệnh; export gắn vào evidence pack; regression chạy sau mỗi lần sửa trong P4.
