# DISCOVERY 18/07 tối — wiring toàn hệ thống + dead code + tiến độ (Lead nhờ agent rà, thay review tay)

Phương pháp: đọc code + git log hôm nay + chạy 2 test suite + probe live URL. Số liệu đo lúc ~chiều tối 18/07.

## 1. Wiring backend ↔ frontend ↔ llm ↔ data — TRẠNG THÁI THẬT

| Mạch | Trạng thái | Bằng chứng |
|---|---|---|
| FE → API | 🔴 **seam vẫn `mockApi`** (working tree, chưa commit) — toàn bộ UI đang nhìn dữ liệu giả dù `http.ts` client thật đã đủ method (extract/pulse/search/createAction/listActions/patchRecord/deleteRecord/healthz) | `lib/api/index.ts` |
| Extract → LLM | ✅ facade `complete_structured` → Gemini thật, timeout tunable, 503 tiếng Việt | live probe |
| Extract → linking/dedupe → Person/Team | ✅ chạy thật (merge + trace + audit) | verify sống trưa 18/07 |
| Search → hybrid retrieval | ✅ keyword ∪ vector (`SEARCH_VECTOR=on`, dense_rank + fail-soft) → compose citation-gate → refusal | `routers/search.py`; live: câu brief #1 trả lời + 2 nguồn |
| Pulse → engine → explain → source_label | ✅ R01–R07; live: **15 card (4 High/5 At-risk/6 Watch), 12/15 có source_label (CR-024), 3 card có AI explain (top-3 theo thiết kế)** | live probe |
| Actions | ✅ POST + GET /actions, FE có `listActions` | routes |
| Auth | ✅ endpoint ghi 401 Bearer/cookie; đọc public cho BGK; login demo | `app/auth.py` |
| Data | ✅ seed 04 trên live, reset guard, audit immutable trigger, embed backfill | git log Lâm/Đông |
| Person/Team | 🟡 dữ liệu có thật trong DB nhưng **không endpoint GET nào expose** → tính năng vô hình với UI/judge | routes |
| Test | ✅ backend **132 pass** (PG thật) · llm **126 pass** | chạy lúc rà |

## 2. 🔴 Phải quyết TRƯỚC freeze — `repository/page.tsx` (Kho Dữ Liệu)

**Đính chính sau khi agent đọc code:** màn này là **chủ đích của Lead** (comment trong page: "màn quản trị/tra cứu do Lead thiết kế ở docs/mockup — mở rộng scope theo CR-023"), UI đã port xong 642 dòng/7 tab, **đang chờ API kho (CR-025 — mở)**. Vấn đề kỹ thuật không đổi: page gọi `api.repository()/updateTaskProgress()/resolveBlocker()/deleteDocument()` chỉ có trong mock — **lật seam sang httpApi (P0.9) là màn này vỡ runtime**, mà P0.9 thì bắt buộc.

→ Phương án (cập nhật theo hiện trạng "UI đã xong, chỉ thiếu dây"):
  (a) **Ẩn tạm khỏi nav tới khi CR-025 xong** (5') — an toàn nhất nếu backend kẹt;
  (b) **CR-025-lite read-only (khuyến nghị):** Đức build 1 endpoint `GET /repository` gộp documents/tasks/blockers/decisions/persons/teams (~30-45', chỉ SELECT); Tú nối tab đọc, giấu 3 nút ghi (progress/resolve/deleteDocument) — vừa cứu màn, vừa làm **Person/Team hết vô hình** (điểm CR-015 đang không nhìn thấy được);
  (c) Build đủ 4 endpoint ghi — KHÔNG kịp, bỏ.

## 3. Dead / stale code (không chặn demo, ghi để dọn sau)

| Chỗ | Tình trạng | Khuyến nghị |
|---|---|---|
| `POST /records/confirm` + `ConfirmRequest` + `test_confirm_gate.py` | Legacy sau auto-commit (test tự ghi chú "draft chỉ còn là trạng thái sót") | GIỮ tới sau thi (xóa giờ này rủi ro > lợi); không nhắc trong demo |
| `frontend/src/app/design-system/**` | Tool nội bộ lọt vào build prod | Ẩn khỏi nav là đủ (đã ẩn); không xóa |
| `Public/aiv nexus*.svg` xóa chưa commit | Treo trong working tree từ sáng | Ai xóa thì commit dọn |
| `fixtures/seed/seed.example.json.tpl` | Template cũ đã thay bằng 04 | Giữ, vô hại |
| `mock.ts` | Cần cho dev offline + đang đỡ `repository` | Giữ; chỉ cấm lên live |

## 4. Tiến độ theo người (đọc từ git log hôm nay — thay review tay của Lead)

| Người | Đã xong hôm nay | Còn treo |
|---|---|---|
| **Đức** | Auth guard + API login/logout (20 test) · timeout/ổn định 503 · actor dispatch · CR-024 source_label card (131 PG pass lúc commit) · smoke | **BASELINE ROI chưa đo** (cần cho slide tiêu chí Problem-relevance trước tối) |
| **Đông** | DISP-22→29: search compose · pulse explain · hybrid RRF · embed backfill · evidence enrich · wording source_label | Verify 6 câu demo trên live (chờ bộ câu Phượng) |
| **Lâm** | Seed 04 + `--reset` guard + runbook trực · immutability trigger (đề xuất) · test PG suite | — (phần chính xong) |
| **Phượng** | Duyệt seed 04 · **Judge Pack 6 tiêu chí** (`d094271`) · wording 401/503/source_label | 6 câu Memory map seed · update-2 FEAT-03 · nhãn rủi ro P1.5 |
| **Tú** | Pivot 3 màn + http client thật + login (build pass, commit `37610f6`) | 🔴 **đường găng**: seam chưa lật lại (P0.9) · Sửa record (P0.5) · render explain (P0.6) · đang tốn giờ vào `repository` (mục 2) |

**Kết luận nhanh:** backend/llm/data đã nối nhau HOÀN CHỈNH và có bằng chứng sống; mắt xích đứt duy nhất là **FE chưa cắm vào API thật** + scope-drift màn repository. Mọi đường đều dồn về Tú — đề nghị Lead chốt mục 2 phương án (a) ngay để trả giờ cho P0.5/P0.6.

## 5. Tái sử dụng từ mockup (`docs/mockup`) — kết quả phân tích chi tiết

**Bản catalog đầy đủ từng tính năng nhỏ (từng nút/prompt/rule, có số dòng):** [MOCKUP-ANALYSIS.md](MOCKUP-ANALYSIS.md).

Kết luận nhanh:
- Phần LÕI (extract auto-commit, quote gate, Q&A refusal, link blocker↔task, person/team dedupe): hệ thống thật **đã có và phần lớn TỐT HƠN mockup** (evidence gate loại record thay vì gắn badge; citation-gate là code không phải lời hứa trong prompt; cosine thật thay keyword-overlap). KHÔNG học theo mockup 2 chỗ: lưu-record-quote-sai-kèm-cảnh-báo, và chat nhiều lượt.
- Đáng khai thác nhất (giá trị ÷ công, chi tiết + số dòng trong MOCKUP-ANALYSIS):
  **Nhóm Tú làm được ngay không cần CR:** (1) Sửa inline Inbox = P0.5 · (4) 2 template mẫu dài ~10' · (8) tách box Tác động/Hành động trên RiskRow · (6) Ma Trận Trách Nhiệm group-by owner (thuần FE) · (5) bảng Audit UI (GET /audit sẵn) · (9) wording CTA auto-commit · (10) nút "Đã Gỡ Xong" blocker (PATCH sẵn).
  **Nhóm cần CR/phối hợp owner:** (2) rule `repeated_blocker` cross-team 8 từ khóa — R01-R07 hiện KHÔNG có rule nào nhìn pattern tổ chức, khớp đúng lời brief "blocker lặp lại ở nhiều team" (Đông) · (3) "Phân Tích Chiến Lược AI" báo cáo CRO cho Ban điều hành — differentiator pitch (Đông/Đức) · (7) badge "AI đã khớp Task" — cần lộ field qua contract (Đức).
- Với quỹ giờ còn lại + đường găng đang ở Tú: đề xuất chỉ chốt **#1, #4, #8** trước freeze; #5/#6 nếu Tú còn sức sau P0.6; #2/#3 ghi CR làm sau CP2 (trước khi nộp 19/07 11:00 vẫn kịp nếu đêm nay ổn) — trừ khi Lead muốn đánh #2 ngay vì nó khớp nguyên văn brief.
