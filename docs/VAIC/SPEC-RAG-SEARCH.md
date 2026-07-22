# SPEC — Hybrid RAG cho Memory Search (CR-022, Đông thực thi)

Nam viết chiều 18/07, sau chẩn đoán live. Mục tiêu: Q3-class trả lời được, Q6-class refuse chắc hơn, **zero regression** so với keyword hiện tại. Deadline: **no-go gate 19:00** — không xanh thì `SEARCH_VECTOR=off`.

## Chẩn đoán làm gốc (đừng sửa thứ không hỏng)

1. **Q3 "Ai phụ trách poster?"** — retrieval ĐÃ hit (OR-match), refuse xảy ra ở compose: quote U-03 *"Poster em làm được 2 bản"* không chứa tên → gate fail-closed đúng luật, không dám trả lời "ai". → Lỗi nằm ở **evidence nghèo context**, không phải retrieval. Fix = đưa `record_title` + `owner/author` vào evidence block.
2. **Semantic miss** — keyword chết khi từ vựng lệch ("vướng" vs "chặn", "phụ trách" vs "làm"). Fix = nhánh vector.
3. **Q6 "ngân sách"** — keyword nhả hit rác ("workshop" trúng title D-01, "sách" ⊂ "danh sách"), refusal sống nhờ compose gate. Vector + ngưỡng distance làm evidence sạch hơn (câu ngân sách không giống record nào → nhánh vector rỗng), giảm phụ thuộc gate.

## Thiết kế (hybrid, fail-soft từng tầng)

```
question ─┬─ keyword hits (GIỮ NGUYÊN hàm hiện tại — phủ decisions + mọi record)
          └─ [SEARCH_VECTOR=on] embed_text(question) (budget EMBED_TIMEOUT_S, lỗi → bỏ nhánh này)
                → SELECT tasks/blockers WHERE embedding IS NOT NULL
                  ORDER BY embedding::halfvec(3072) <=> :q::halfvec(3072) LIMIT 8
                  (PHẢI cast halfvec 2 PHÍA — trúng index HNSW, xem ghi chú models.py)
                → lọc cosine distance ≤ THRESH (xuất phát 0.55, tune trên 6 câu BA/04 + 2 câu nhiễu)
   union + dedupe (id record) → evidence blocks GIÀU CONTEXT → compose gate (KHÔNG ĐỔI)
```

**Evidence block mới** (đổi nội dung đưa vào compose, KHÔNG đổi shape `SearchResponse`):
```json
{"id": "EV-0", "quote": "...", "type": "status_update", "created_at": "...",
 "record_title": "Poster final", "owner_or_author": "Hà"}
```
- task → `owner`; blocker → `dependency_owner_or_team`; decision → `decided_by`; kèm `author` của SourceDocument nếu có.
- `llm/prompts/search_answer.md` (file Đông): cho phép dùng `record_title`/`owner_or_author` để trả lời "ai/của ai" — vẫn CHỈ từ evidence, citation ⊆ evidence giữ nguyên.

**Backfill embedding** — `backend/app/embed_backfill.py` (file MỚI, Đông):
- Embed mọi task/blocker `state='confirmed'` có `embedding IS NULL` (task→title, blocker→title — CÙNG quy ước extract.py); idempotent; fail-soft từng record; log số lượng.
- Chạy: `python -m app.embed_backfill`. Nam sẽ móc vào `make reset`/`make seed` sau khi script có. Hiện seed 04: 14 task + 4 blocker chưa có vector.

**Kill-switch:** env `SEARCH_VECTOR` (default `on`). `off` → hành vi y hệt hôm nay. Đây là đường rollback 1 biến khi 19:00 chưa xanh hoặc acceptance 21:30 gặp lạ.

**Audit:** `search_answered.detail` thêm `retrieval: {"kw": n, "vec": m}` — bằng chứng RAG thật cho rubric tiêu chí 2 (không đổi shape response).

## Test (vào suite test_pg.sh, offline — stub embedder như test_linking)

1. Q3 semantic: evidence kèm owner → compose stub trả được "Hà" (hoặc ít nhất evidence chứa owner_or_author).
2. Q6: nhánh vector rỗng (câu ngân sách xa mọi record) + keyword rác → end-to-end vẫn refuse.
3. `SEARCH_VECTOR=off` → kết quả y hệt bộ test retrieval cũ (regression guard).
4. Embed fail (stub ném lỗi) → search vẫn trả như keyword thuần.

## Ranh giới (CR-021)

`search.py` phần retrieval là của Lâm, route của Đức — CR-022 điều phối Đông đứng làm (tiền lệ CR-020); Lâm không phải làm gì (keyword giữ nguyên làm fallback), Đức + Lâm review diff sau. Shape API/contract không đổi → trong quyền CR-021.
