# Duy Đông (AI) — checklist (re-scoped CR-011)

🌅 **SÁNG 18/07 — còn 3 việc** (phần lớn checklist dưới đã xong đêm qua, xem `BRIEFING-18-07.md`):
1. Nối nốt `explain_pulse_card` vào `pulse.py` (vế 2 CR-020, đang WIP lúc 02:00) → commit → **tự redeploy** (`docker compose up -d --build api` + `make smoke` — CR-021/023). Hiện 0/19 card có explanation.
2. Prompt compose: câu "when raised" đang lộ timestamp thô `16:42:57.215963+00:00` — format ngày người đọc.
3. FPT key về → flip `AI_PRIMARY=fpt` + verify live (CR-017).

🎯 **CHIỀU 18/07 — CR-022 (Nam chốt): Memory Search lên hybrid RAG — em thực thi, spec ĐỦ Ở `docs/VAIC/SPEC-RAG-SEARCH.md`:**
1. Nhánh vector trong `search.py` (top-8 halfvec-cast, ngưỡng distance, union keyword) + evidence block kèm `record_title`/`owner_or_author` — **đây là fix gốc Q3 UAT-08** (refuse do evidence thiếu tên người, KHÔNG phải retrieval).
2. `backend/app/embed_backfill.py` mới — seed 04 đang 14 task + 4 blocker chưa có vector.
3. Prompt `search_answer.md` nhận field mới; 4 test theo spec (stub embedder, offline).
4. Kill-switch `SEARCH_VECTOR=off`. **No-go gate 19:00** — không xanh thì off, keyword vẫn là luồng đã pass dry-run.

## A — NGAY BÂY GIỜ (song song artefact BA)
- [x] ~~Test FPT~~ — FPT **chưa cấp key** → CR-017: Gemini (`gemini-2.5-flash`) primary tạm, DoD đọc là "LLM primary gọi thật"; có key thì flip lại
- [x] Adapter: interface + driver FPT/OpenRouter/Gemini, cache, `DEMO_LIVE=1` khóa primary (DISP-17), `provider + request_id` vào audit (DISP-18/21)
- [x] Fail-closed + fail-soft: search fail-closed no-evidence (DISP-22), embedding fail-soft trong extract

## A' — khi có `02_extraction_contract.json` của Phượng
- [x] Prompt extraction bám contract — v1.5.1 (DISP-19/20/20b: few-shot partial, rule hoàn-thành-tương-lai)
- [x] Validate schema + retry; log model/latency — không log key
- [◐] Chạy 10 ví dụ của Phượng — gate nội bộ 9/10 (qwen); **chốt 10/10 CÙNG PHƯỢNG chấm** khi Phượng rảnh sáng nay

## B — 18/07 sáng
- [x] Nối extraction vào `POST /extract` — ✅ chạy live (Gemini theo CR-017), kèm dedupe/link/Person-Team (DISP-12v2 + `01aab0b`)
- [x] Prompt **Memory Search** compose từ evidence + refusal đúng câu cố định — ✅ live (DISP-09/22); dry-run 6 câu: 3 trả lời đúng, refusal chuẩn

## C — 18/07 chiều
- [ ] Search chạy đủ **6 câu acceptance** (why offline · who owns poster · when raised · what blocking registration · why cap 150 · câu không có data → refusal) — chấm expected cùng Phượng
- [ ] AI giải thích tác động + gợi ý action trên Pulse card (AI CHỈ giải thích — risk do rule engine tính)

## D — 18/07 tối
- [ ] 21:30 acceptance: chạy case **bypass-cache FPT live** — audit hiện provider+request_id
- [ ] Trực AI; khóa prompt sau acceptance

## E — 19/07 sáng
- [ ] Hỗ trợ quay video (cảnh extract + search); tổng hợp log model/latency cho project description + AI collaboration log
