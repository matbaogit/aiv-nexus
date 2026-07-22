# MVP-DRAFT — dựng lại từ ĐỀ BÀI + BRIEF (bản đối chiếu, Lead 18/07 ~14:00)

> **Tiêu chí chấm:** dùng bộ THẬT 6 tiêu chí/100đ tại [RUBRIC.md](RUBRIC.md) (Kỹ thuật 20 · AI-Native 20 ·
> Kinh doanh&Pilot 20 · UX 15 · An toàn/Grounding 15 · Trình bày 10). Mọi nhắc đến "Deployment 15%/Startup
> potential" ở các bản trước là bộ đoán cũ — lỗi thời.

> **Mục đích:** bản "clean-room" — chỉ nhìn [debai.md](debai.md) + [brief_cp1.md](brief_cp1.md),
> KHÔNG nhìn code — rồi đối chiếu ngược với hệ thống thật để lộ gap trước CP2 (còn ~9h).
> Sau khi codex soi + merge: phần chốt đổ về `MVP.md` (nguồn sự thật), file này giữ làm căn cứ đối chiếu.
> Mock tham khảo của Lead: <https://aiv-nexus.ai.studio/> — SPA nên agent chỉ đọc được shell
> (3 module Inbox/Pulse/Memory, tiếng Việt); chi tiết bên trong Tú mở trực tiếp để so.

## 1. Đề bài nói gì → sản phẩm phải là gì

| Painpoint (debai.md) | Sản phẩm phải có |
|---|---|
| Weekly update thu thập thủ công, không format, không realtime | Ô paste update tự do → máy tự cấu trúc hóa (task/blocker/decision/owner/deadline + nguồn) |
| Blocker lộ ra khi đã trễ | Radar chủ động: quá hạn, gần hạn, stale, dependency chặn nhiều việc, blocker lặp ở nhiều team |
| Decision phải giải thích lại nhiều lần, context rải rác | Hỏi tự nhiên → trả lời CÓ NGUỒN; không nguồn → từ chối |
| Vài người giữ toàn bộ bối cảnh (single point of failure) | Institutional memory tra được bởi BẤT KỲ AI: volunteer mới, ban điều hành |
| Mỗi tuần "tái tạo shared context" | Bức tranh vận hành luôn sẵn (Pulse) + next action có owner |

## 2. Persona × việc phải làm được trong demo

| Persona (brief) | Cảnh demo chứng minh |
|---|---|
| Team Lead / PM | Mở Pulse → thấy rủi ro xếp hạng + bằng chứng + bấm giao follow-up action |
| Core team | Hỏi "Tại sao team quyết định tổ chức offline?" → câu trả lời + source card |
| Volunteer mới | Hỏi "Điều gì đang chặn workshop tháng 8?" → hiểu ngay không cần hỏi ai |
| Ban điều hành | Pulse tổng quan (đếm High/At-risk/Watch) + mọi thứ có audit |

## 3. Luồng P0 (từ brief, đúng 5 luồng — không hơn)

1. **Ingest & cấu trúc hóa:** paste update/meeting note → AI trích task/blocker/decision (+quote) → lưu → NGƯỜI review-sửa-xóa được ngay. *(Giọng nói chuẩn khi demo/pitch cho lời hứa "human-in-the-loop" của brief: xem bảng đối chiếu trong [brief_cp1.md](brief_cp1.md) — "mọi record đều review, sửa, xóa được, audit đầy đủ"; KHÔNG nói "duyệt trước khi lưu".)*
2. **Radar chủ động:** rule engine (quá hạn/gần hạn/stale/đa-task/lặp-liên-team) → card có level + bằng chứng + **AI giải thích tác động** + gợi ý hành động.
3. **Hành động:** từ card → giao follow-up (ai, hạn nào) — "tập trung vào hành động".
4. **Memory hỏi–đáp có nguồn:** 2 câu mẫu brief phải chạy; không nguồn → từ chối đúng nguyên văn.
5. **Gộp blocker lặp:** 2 update từ 2 team về cùng vụ chặn → MỘT blocker (điểm khác biệt).

## 4. Wireframe 4 màn (chuẩn để Tú đối chiếu mock ai.studio + UI thật)

### 4.1 Login (demo)
```
┌──────────────────────────────────────┐
│  AIV Nexus                           │
│  [demo@aiv.org        ] (điền sẵn)   │
│  [demodemo            ] (điền sẵn)   │
│  [ Đăng nhập ]                       │
│  ghi chú nhỏ: tài khoản demo cho BGK │
└──────────────────────────────────────┘
```

### 4.2 Inbox — "biến update rời rạc thành dữ liệu có cấu trúc"
```
┌ Inbox ───────────────────────────────────────────────────────┐
│ [ô paste update tự do ......................... ] [Gửi]      │
│ (placeholder = đúng update demo U-01)                        │
├──────────────────────────────────────────────────────────────┤
│ KẾT QUẢ — badge: [Đã lưu ✓] [provider: gemini] [request-id]  │
│                                                              │
│ ▸ Việc (2)      ── mỗi dòng: title · owner · hạn · trạng thái│
│     [✎ Sửa] [🗑 Gỡ]           ← BẮT BUỘC có Sửa (P0.5)       │
│ ▸ Blocker (1)   ── type · chặn những việc: •a •b •c (list)   │
│     dep-owner: team Design ·  "…quote nguồn in nghiêng…"     │
│ ▸ Quyết định (0)                                             │
│ ▸ Máy thấy chưa rõ (missing_information) — nền vàng          │
└──────────────────────────────────────────────────────────────┘
```
Nguyên tắc: mọi item PHẢI kèm quote nguồn; sửa/xóa ngay tại chỗ; không có bước chờ duyệt.

### 4.3 Pulse — "phát hiện sớm + hành động"
```
┌ Pulse ───────────────────────────────────────────────────────┐
│ [ 🔴 High n ] [ 🟠 Sắp rủi ro n ] [ 🟡 Theo dõi n ]  ← filter │
├──────────────────────────────────────────────────────────────┤
│ ┌ CARD (nặng trước) ─────────────────────────────────────┐   │
│ │ 🔴 High · R01+R02   Đợi banner final từ team Design    │   │
│ │ Một việc đang chặn 3 công việc khác                    │   │
│ │ Chặn: • Mở form đăng ký • KH truyền thông • Bài social │   │← P1.1
│ │ "…quote nguồn…"                                        │   │
│ │ 🤖 AI giải thích: vì sao nặng, ảnh hưởng gì  ← P0.6    │   │
│ │ Gợi ý: Design Lead xác nhận ETA   [Giao follow-up →]   │   │
│ └────────────────────────────────────────────────────────┘   │
│ ▸ Đã ghi nhận (n) — bảng thu gọn                             │
└──────────────────────────────────────────────────────────────┘
```

### 4.4 Memory — "institutional memory có bằng chứng"
```
┌ Memory ──────────────────────────────────────────────────────┐
│ [Ô hỏi ..........................................] [Hỏi]    │
│ gợi ý: (Điều gì đang chặn workshop tháng 8?)  ← P0.7         │
│        (Tại sao team quyết định tổ chức offline?)            │
├──────────────────────────────────────────────────────────────┤
│ CÂU TRẢ LỜI (chỉ từ evidence)                                │
│ NGUỒN: [update 12/07] "…quote…" · [meeting note] "…quote…"   │
│ — hoặc khi không có nguồn —                                  │
│ ⚠ "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."  │
└──────────────────────────────────────────────────────────────┘
```

### Trạng thái màn hình (áp cho cả 3 màn — codex soi, giữ)

Mỗi màn phải có đủ: **loading** (nút disabled + spinner) · **lỗi** (một câu tiếng Việt + nút thử lại,
không stacktrace) · **rỗng** (hướng dẫn bước tiếp theo) · **Gỡ có xác nhận** (tránh xóa nhầm khi demo run).
Inbox/Pulse/Memory hiện đã có error state; **xác nhận trước khi Gỡ chưa có — Tú thêm cùng P0.5.**

## 5. Đối chiếu draft ↔ hệ thống thật (18/07 ~14:00)

| Mục draft | Hệ thống | Kết luận |
|---|---|---|
| Luồng 1 ingest + review-sửa-xóa | Extract+auto-commit+quote ✓; UI có Gỡ, **chưa có Sửa** | 🔴 P0.5 |
| Luồng 2 radar + AI giải thích | R01–R07 ✓, explain backend ✓, **UI chưa render** | 🔴 P0.6 |
| Luồng 3 follow-up action | FollowUpModal ✓ | ✅ |
| Luồng 4 hai câu brief + refusal | Search compose + refusal ✓; **câu gợi ý chưa đúng 2 câu brief** | 🟡 P0.7 |
| Luồng 5 gộp blocker liên team | Dedupe chạy thật ✓; **chưa nằm trong demo script** | 🟡 P0.8 |
| Seam = API thật, không MOCK badge | working tree đang lật về mock | 🔴 P0.9 |
| Blocker card list việc bị chặn | alert chỉ có số đếm | 🟡 P1.1 |
| Onboard volunteer mới (persona 3) | = chính Memory, cần 1 câu demo dạng "ai phụ trách X?" | ✅ (script) |
| Placeholder Inbox = update demo | placeholder generic | 🟢 nhỏ, làm cùng P0.5 |

## 5b. Đối chiếu MOCKUP của Lead (`docs/mockup/` — app 5 tab, đã đọc code 18/07 chiều)

Mockup = React app dark-theme 5 tab: Bảng Vận Hành · Trích Xuất AI · Trợ Lý Tra Cứu · Căn Cứ Volunteer mới · Kho Dữ Liệu, kèm **persona switcher** "Xem Với Vai Trò" (4 vai brief). Quyết định lấy/bỏ theo quỹ ~9h:

| Thứ mockup có mà UI thật chưa có | Giá demo | Quyết |
|---|---|---|
| **6 câu gợi ý QA** (gồm 2 câu brief dạng đầy đủ + "Ai chịu trách nhiệm…", "Phương án dự phòng…") | Cao, ~0 công | ✅ **LẤY NGAY** — thay `SEARCH_SUGGESTIONS`, nhưng Phượng phải **map về seed 04 thật** (mockup dùng db.json riêng — tên "Vy Designer", "bài PR" KHÔNG có trong seed; giữ CẤU TRÚC câu, thay thực thể cho khớp seed) = chính là P0.7 |
| **Banner Pulse** "AIV Nexus đã quét lúc HH:MM — phát hiện N tín hiệu rủi ro chủ động" | Khá, ~15' | ✅ LẤY (P1.4 mới) — một dòng trên Pulse, bán chữ "chủ động" của brief |
| Nhãn loại rủi ro có tên nghiệp vụ ("Điểm nghẽn lặp lại", "Phụ thuộc nghiêm trọng") thay vì mã R0x | Khá, ~15' | ✅ LẤY (P1.5) — map R0x → nhãn tiếng Việt cạnh mã rule; Phượng chốt wording |
| **Persona switcher** đổi vai → route màn phù hợp | Cao nhưng đắt | ❌ KHÔNG CODE — demo script ĐÓNG VAI từng persona bằng lời (script §6 đã map persona→cảnh). Nếu dư giờ sau acceptance: dropdown chỉ đổi câu gợi ý Memory, không phân quyền |
| **Căn Cứ Volunteer mới** (welcome + checklist tương tác + ma trận phụ trách) | Persona 3 brief | ❌ KHÔNG CODE màn riêng — demo persona này bằng Memory (câu "Ai phụ trách X?"); pitch nói "không gian onboarding là roadmap" |
| **Kho Dữ Liệu** (browse/search toàn bộ record + xóa document) | Minh bạch | ❌ KHÔNG CODE — "Đã ghi nhận" trong Pulse + audit API đủ trả lời judge |
| Nút **Tháo gỡ blocker** (resolve ≠ xóa), **slider tiến độ task** | Đẹp nhưng cần schema mới | ❌ BỎ — backend không có status resolve/progress %; không claim |
| Footer "Powered by Gemini" + header stats đếm nhanh | Thấp, ~10' | 🟡 tùy Tú, làm sau acceptance |
| ⚠️ Mockup extractor có bước **Confirm/Save** | — | **KHÔNG theo mockup chỗ này** — hệ thống thật auto-commit + sửa/xóa (giọng chuẩn ở brief_cp1.md). Tú so mockup để lấy THẨM MỸ/bố cục, không lấy hành vi confirm |

Theme: mockup dark-gradient premium; UI thật theo design system sẵn có — **không đổi theme lúc này**, chỉ lấy bố cục/wording.

## 6. Demo script 5' — CÓ KẾT QUẢ KỲ VỌNG từng bước (codex soi: không hứa thứ chưa chắc xảy ra)

**Điều kiện tiên quyết (trước MỖI lần quay/diễn):** `make reset` → seed 04 sạch (U-01/B-01/T-01
KHÔNG nằm trong seed — thiết kế sẵn để paste sống); rehearsal xong PHẢI reset lại.

| # | Cảnh | Thao tác | KẾT QUẢ KỲ VỌNG (đã verify live 18/07) |
|---|---|---|---|
| 1 | (30s) Mở màn | Painpoint 3 câu + login demo (account công khai CHO BGK, không quyền admin) | Vào Inbox |
| 2 | (60s) Inbox | Paste U-01 sống | Kết quả cấu trúc + quote nguồn từng item; badge Đã lưu + provider gemini. SỬA 1 field (owner/hạn) + GỠ 1 item → biến mất, có xác nhận |
| 3 | (90s) Pulse | Mở Pulse | Card **High R02** của B-01 mọc từ update vừa paste (arc đã verify: B-01 chặn 3 việc). Chỉ list việc bị chặn + 🤖 AI giải thích. Bấm Giao follow-up → toast xác nhận "Đã giao … cho …" |
| 4 | (45s) Gộp liên team | Paste update team 2 cùng vụ chặn | Quay lại Pulse: **số card KHÔNG tăng** (nói to số đếm trước–sau), affected_work của card dài ra — "blocker lặp lại ở nhiều team" |
| 5 | (60s) Memory | 2 câu brief + 1 câu không có dữ liệu | 2 câu đầu: trả lời + source card mở được; câu 3: đúng nguyên văn "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có." |
| 6 | (15s) Chốt | 1 câu kiến trúc + audit | NÓI (không hứa màn UI): "mọi thao tác đều ghi audit append-only" — acceptance chứng minh bằng `GET /api/v1/audit`, video không cần zoom |
