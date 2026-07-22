# BRIEFING sáng 18/07 — đọc 3 phút rồi làm (Nam viết ~02:00 đêm 17→18)

**Mốc hôm nay (sống còn):** 11:00 nộp CP1 · ~15:00 checkpoint cut-line · 18:30 cut-off nội bộ FE · **20:00 RC freeze** · 20:30 deploy · **21:30 acceptance** · 22:00 secret-scan + repo PUBLIC · **23:00 CP2** (live URL + GitHub public).

## Đêm qua đã xong gì (Nam + Đông takeover, ~25 commit)

- **WIP của mọi người đã CHỐT hộ** bằng commit takeover (`5511d7c` Lâm · `3093100` Đức · `c75eb31` Tú) — theo lệnh Lead CR-018. **Ai dậy thì REVIEW commit mang tên mình thay vì làm lại.** Snapshot gốc Nam giữ, cần đối chiếu thì hỏi.
- **CR-015 auto-commit + hậu kiểm** (Nam làm thay Đức, `40e619b`): extract → tự lưu `system:auto`, PATCH/DELETE `/records/{kind}/{id}` + audit. Live rồi.
- **Login demo** (`/auth/login|logout`, cookie HMAC, middleware guard) + **FE gỡ mock nối 9 API thật** — verify đủ trên domain. Credential demo: `demo@aiv.org` / `demodemo` (cố ý công khai cho BGK).
- **Đông:** linking/dedupe + Person/Team chạy thật trong extract (`01aab0b`), search compose live (`fff083c` DISP-22), prompt v1.5.1 gate 9/10, eval log provider.
- **Test:** 47/47 PASS trên PG pgvector cô lập. **Mìn conftest đã gỡ** (`f108b86`): DB test giờ là `nexus_test` + guard cứng — chạy pytest không thể xóa seed demo nữa.
- Gitleaks toàn history: sạch. Deploy live đang chạy bản mới nhất (api + web).

## Việc sáng nay — theo người, thứ tự trong mục là thứ tự ưu tiên

### Nam (Lead)
1. Soát [CP1-draft.md](../VAIC/CP1-draft.md) → **nộp CP1 trước 11:00**.
2. Duyệt 4 artefact BA (mở khóa freeze schema + seed + baseline Đức).
3. Cùng Phượng+Lâm **quyết vụ Anh↔Việt của search** (xem mục Phượng) — chặn acceptance.
4. README: setup + ghi credential demo cho BGK; trưa điều phối `make reset` + seed 04.

### Đức — REVIEW trước, code sau
1. Review 3 diff mang tên mình: `3093100` (UUID DTO), `40e619b` (auto-commit CR-015 — Nam làm thay, xem CR-018/CR.md), wiring CR-020 của Đông trong `search.py`/`pulse.py`.
2. Còn của Đức: ổn định API (timeout, lỗi FPT → thông báo tử tế), publish OpenAPI cho Tú.
3. **BASELINE: vẫn CẤM đọc seed** — chờ Nam báo giờ sau khi Phượng duyệt nội dung seed.

### Lâm — REVIEW rồi vào seed
1. Review `5511d7c` (models/engine/seed bị commit hộ) + phần Person/Team Đông đã ghép quanh models.
2. **Seed bản 04 CR-014** (việc chặn acceptance nặng nhất): bỏ U-01/T-01/B-01 khỏi seed, offset ngày, 4 task seed thẳng, đủ `confirmed_at/by`, idempotent theo `seed_key`. Nội dung chờ Phượng duyệt — phối hợp sớm.
3. **Retrieval Anh↔Việt** (nếu Nam quyết đi hướng kỹ thuật): câu Anh "registration" không match "đăng ký" → refuse oan câu acceptance số 4. Phương án: map từ khóa song ngữ, hoặc dùng pgvector sẵn có (CR-015 cho phép).

### Đông
1. Đang nối `explain_pulse_card` vào `pulse.py` (WIP trong tree lúc 02:00) — xong thì commit + báo Nam redeploy api. Hiện 0/19 card có explanation.
2. Chỉnh prompt compose: câu "when raised" đang lộ timestamp thô `16:42:57.215963+00:00` — format ngày cho người đọc.
3. FPT key về thì flip `AI_PRIMARY=fpt` + verify (CR-017).

### Tú
1. ⚠ **Seam đang bật mock trong tree** (`lib/api/index.ts`: `IS_MOCK=true`) — dev xong nhớ **flip lại `httpApi` + `IS_MOCK=false` TRƯỚC khi build/deploy**; bản live hiện tại vẫn là API thật, đừng build đè từ tree đang mock.
2. ⚠ Khi flip: bỏ mapping số ít trong `remove()` của Inbox (`"task"` → backend cần `"tasks"`) — đang khớp mock, flip sang http là 404.
3. Commit WIP đang dở (pulse RiskRow/RiskSummary, wording.ts, login/page.tsx, globals.css).
4. Wording theo `docs/WORDING-REVIEW.md` (CR-019) — chữ chốt bởi Phượng. UI freeze 20:00.

### Phượng
1. **Chốt chữ** theo `docs/WORDING-REVIEW.md` — Tú đang chờ để áp.
2. **Duyệt nội dung seed** của Lâm → báo Nam mở cửa sổ baseline Đức.
3. **Chốt 6 câu acceptance + ngôn ngữ** (khuyến nghị của Nam: chuyển sang tiếng Việt — dry-run đêm qua: 6 câu tiếng Anh chỉ 3 câu trả lời được, câu #4 refuse oan vì retrieval không bắc cầu Anh↔Việt; cùng câu đó tiếng Việt trả lời đúng).
4. Chấm 10 ví dụ extraction cùng Đông (gate 10/10).

## Trạng thái live lúc 02:00

`https://aiv-nexus.vaic.matbao.ai` — login OK, extract auto-commit + dedupe + linking OK, search compose Gemini thật + refusal đúng câu cố định, pulse 19 card (chưa có AI explanation). DB demo còn rác smoke (5 bản poster trùng) — **trưa nay `make reset` + seed 04 rồi mới chạy acceptance thật.**
