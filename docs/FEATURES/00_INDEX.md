# AIV Nexus — Feature Specs (RE-SCOPED theo CR-011, 17/07 tối)

**Scope chuẩn: [`docs/VAIC/MVP.md`](../VAIC/MVP.md) + DoD BTC.** Bảng dưới là trạng thái từng spec sau re-scope — **cột Δ thắng nội dung cũ trong file spec**. 4 artefact BA (`docs/BA/01..04`) là contract chi tiết; spec cũ chỉ còn giá trị tham khảo ngữ nghĩa (immutable, confirm gate, quote).

| ID | Spec | Trạng thái | Δ theo CR-011 |
|---|---|---|---|
| FEAT-01 | Import & Source | **SỬA** | Nguồn vào = paste update trên UI + seed loader (không còn fixture pack import). Giữ: source immutable, không UPDATE/DELETE |
| FEAT-02 | Extraction | **SỬA** | Schema output = `docs/BA/02_extraction_contract.json` (thay 7 claim-type); model = **FPT**; giữ: source_quote, null-không-đoán, missing_information |
| FEAT-03 | Review & State | **SỬA MẠNH** | State chỉ còn `draft → confirmed` (+ Reject) + audit log append-only; bỏ event-sourcing/ReviewEvent/409. Giữ: confirm gate — draft không vào Pulse/Search |
| FEAT-04 | Node 2 Assessment | **CUT** | Không còn LLM Node 2 riêng. Blocker = extraction typed (5 type) + rule engine R01–R06. Conflict handling phức tạp bỏ |
| FEAT-05 | Clarification Loop | **CUT** | Thay bằng `missing_information[]` + nhãn "cần làm rõ" trong Inbox. Không loop 2-approve |
| FEAT-06 | Projection | **CUT (merge)** | Pulse/Search đọc thẳng bảng confirmed. Không projection/rebuild riêng |
| FEAT-07 | Pulse + Rule Engine | **SỬA MẠNH** | Pulse = **3 risk cards (High/At Risk/Watch)** + confirmed items + next actions. Rule = **R01–R06** (`docs/BA/03_risk_rule_matrix.md`), precedence lấy mức cao nhất. AI chỉ giải thích + gợi ý action |
| FEAT-08 | Demo UI | **SỬA** | 7 surface → **3 màn hình**: Inbox · Pulse · Memory (chi tiết: `docs/TASKS/06_FE_TU.md`) |
| FEAT-09 | Eval Harness | **SỬA MẠNH** | EVAL-001..011 → **UAT 12 case** (BA-P0.6, map DoD) + **acceptance pack** (6 câu search + 3 risk case + expected). Chấm tay trên live URL, không cần harness code |
| FEAT-10 | Fixture Pack | **SỬA MẠNH** | F-01..18 → **seed story** BA-P0.5 (12 updates, 3 notes, 4 tình huống blocker, 3 decisions, 6 evidence search, timestamp cũ cho R04). Phượng định nghĩa/duyệt, Lâm implement |
| FEAT-11 | LLM Adapter | **SỬA** | Primary = **FPT Serverless Inference** (DoD: gọi thật; credit hết 19/07 → cache; `DEMO_LIVE=1` bypass cache + audit provider/request_id). Fallback OpenRouter/Gemini + badge |
| FEAT-12 | Deploy & Reset | **SỬA** | Mốc thật: RC 20:00 → deploy 20:30 → acceptance 21:30 → **22:00 secret-scan + repo PUBLIC → CP2 23:00 (18/07)**. Giữ Traefik/compose/README |
| FEAT-13 | ~~Backup Queries~~ → **Memory Search** | **REWRITE — P0** | Xem [13_backup_queries.md](13_backup_queries.md) (đã viết lại). DoD: ≥5 câu + no-evidence refusal |

## Luồng E2E duy nhất
`Paste → FPT extract → review/confirm → Postgres memory → R01–R06 → Pulse 3 cards → Search + source card`

## Nguyên tắc xuyên suốt (không đổi qua re-scope)
1. AI chỉ extract/giải thích/trả lời từ evidence — không confirm, không tự hành động, không tính risk.
2. Source immutable; fact AI-extract bắt buộc `source_quote` (Action người nhập thì không); null-không-đoán.
3. Confirm gate: `draft` không xuất hiện ở Pulse/Search. Audit log append-only cho mọi mutation.
4. Rule engine + retrieval deterministic; no-evidence → câu từ chối cố định.
5. UI đọc API thật khi demo; badge resilience khi fallback — không giấu.
