# Rà soát wording UI — AIV Nexus (khử "kỹ thuật", chỉ tiếng Việt)

> **Nguồn**: skill `/mb-wording` chạy đêm 18/07/2026 (Nam điều phối + codex advisory read-only).
> **Quyền chốt chữ thuộc BA (Phượng) — BA-D-012.** File này là danh sách đề xuất để BA duyệt;
> DEV áp lại qua `frontend/src/lib/wording.ts` (biến i18n), **không tự chế chữ rải rác**.
> **Không đổi logic/biến — chỉ đổi chuỗi hiển thị.**

## Bối cảnh & phạm vi

- Gom **363 dòng** chuỗi hiển thị từ: 3 màn chính (Inbox `page.tsx`, Pulse, Memory) + Login + layout (AppHeader/AppSidebar/UserDropdown).
- Tiêu chí: **chỉ tiếng Việt**, khử từ kỹ thuật / tiếng Anh lạc lõng / câu lỗi trần trụi lộ ra người dùng cuối (điều phối viên + volunteer cộng đồng, không rành kỹ thuật).
- Nhãn chuẩn hiện gom ở `frontend/src/lib/wording.ts` — **chất lượng tốt, đúng brand voice** (RISK_LABEL, RULE_REASON dịch R01–R07 sang tiếng người, RECORD_BADGE, TASK_STATUS_LABEL…). Các phát hiện dưới đây là chuỗi **hardcode còn sót ngoài `wording.ts`** hoặc chuỗi động lộ dữ liệu thô.
- Cấm lộ trên UI (nhắc lại từ `wording.ts`/BA-D-012): `projection`, `claim`, `idempotent`, `R01–R07`, `INSUFFICIENT_EVIDENCE`, `provider/model` thô, `undefined`/`NaN`. Null → `—`.

## 🔴 Nhóm 1 — Lỗi thật: rò tiếng Anh / kỹ thuật ra người dùng (ưu tiên sửa trước freeze 20:00)

| # | file:line | Hiện tại | Đề xuất | Lý do |
|---|---|---|---|---|
| 1 | `app/(admin)/page.tsx:45` | `e.message` (nhánh Error) | "Chưa trích xuất được update, thử lại giúp mình nhé." | Pattern `e instanceof Error ? e.message : "…"` — **nhánh phổ biến nhất hiện message thô** (vd `Failed to fetch`, `TypeError`), fallback tiếng Việt chỉ chạy ở nhánh hiếm. Phải đảo logic: luôn hiện câu thân thiện, `console.error(e)` giữ lỗi gốc để debug. |
| 2 | `app/(admin)/page.tsx:69` | `e.message` | "Chưa gỡ được mục này khỏi bộ nhớ, thử lại giúp mình nhé." | Cùng lỗi (thao tác xóa record hậu kiểm). |
| 3 | `app/(admin)/pulse/page.tsx:35` | `e.message` | "Không tải được Pulse, thử lại giúp mình nhé." | Cùng lỗi (tải danh sách rủi ro). |
| 4 | `app/(admin)/memory/page.tsx:37` | `e.message` | "Chưa tìm được câu trả lời, thử lại giúp mình nhé." | Cùng lỗi (Memory Search). |
| 5 | `app/(admin)/pulse/FollowUpModal.tsx:40` | `e.message` | "Chưa giao được việc, thử lại giúp mình nhé." | Cùng lỗi (tạo follow-up action). |
| 6 | `app/login/LoginForm.tsx:35` | `data?.message` từ backend | Ánh xạ: sai credential → "Email hoặc mật khẩu chưa đúng."; mặc định → "Không đăng nhập được, thử lại giúp mình nhé." | Hiện message thô từ response server (có thể tiếng Anh / lộ chi tiết xác thực). |
| 7 | `app/(admin)/page.tsx:131` | `AI: {result.provider}` | "Đã xử lý tự động" (bỏ tên provider) | `provider` là chuỗi hạ tầng thô (mock = `"scripted"`) — lộ tên nhà cung cấp/model. Vi phạm tinh thần cấm BA-D-012. Nếu cần minh bạch resilience thì dùng badge "chế độ dự phòng", **không hiện tên provider**. |

**Ghi chú kỹ thuật cho DEV (Tú):** 5 chỗ `e.message` (mục 1–5) có chung anti-pattern. Sửa: bỏ `e.message` khỏi câu hiển thị, luôn dùng câu tiếng Việt cố định, log `e` gốc qua `console.error`. Đây **là sửa logic tối thiểu để không lộ chữ kỹ thuật** — nằm trong tinh thần skill (đổi chuỗi hiển thị), không đổi luồng nghiệp vụ.

## 🟡 Nhóm 2 — Tiếng Anh lạc lõng giữa UI tiếng Việt (dễ sửa, nên làm)

| # | file:line | Hiện tại | Đề xuất |
|---|---|---|---|
| 8 | `app/(admin)/memory/page.tsx:15` | `Why did we choose offline workshop?` | "Vì sao chọn workshop trực tiếp?" |
| 9 | `app/(admin)/memory/page.tsx:16` | `What is blocking registration?` | "Điều gì đang cản trở mở đăng ký?" |
| 10 | `app/(admin)/memory/page.tsx:17` | `Why was registration capped at 150?` | "Vì sao giới hạn đăng ký ở 150?" |
| 11 | `app/(admin)/memory/page.tsx:18` | `What is the event budget?` | "Ngân sách sự kiện là bao nhiêu?" |
| 12 | `app/(admin)/memory/page.tsx:65` | placeholder `vd: What is blocking registration?` | "Ví dụ: Điều gì đang cản trở mở đăng ký?" |
| 13 | `app/(admin)/pulse/RiskRow.tsx:133` | "Tạo follow-up" | "Tạo việc cần làm" (đồng bộ với "Giao việc" trong FollowUpModal) |

**Ghi chú:** `SUGGESTIONS` (mục 8–11) là mảng demo cứng đầu file `memory/page.tsx` — 4 câu gợi ý bấm sẵn, hiện **100% tiếng Anh**. Nên đưa vào `wording.ts` (vd `SEARCH_SUGGESTIONS`) để BA quản một chỗ.

## 🟢 Nhóm 3 — Chrome thừa của template TailAdmin (ngoài 3 painpoint)

| # | file:line | Hiện tại | Khuyến nghị |
|---|---|---|---|
| 14 | `layout/AppHeader.tsx:52` | `aria-label="Toggle Sidebar"` | "Mở/thu gọn thanh điều hướng" (nhãn screen-reader vẫn là UI, cần tiếng Việt) |
| 15 | `layout/AppHeader.tsx:147` | ô search `Tìm kiếm...` + phím tắt ⌘K | **Đề nghị GỠ HẲN** — search box còn sót của template TailAdmin, **chưa wire vào tính năng nào**. `AppSidebar.tsx:24` ghi rõ "không thêm màn ngoài 3 painpoint (LD-D-003)". Giữ lại = giả vờ có tính năng chưa chạy, dễ mất điểm khi BGK bấm thử. **Chờ Lead/BA quyết.** |

## Cảnh báo ngoài phạm vi wording tĩnh (giao BA + backend)

Nội dung **động** do AI/backend trả về có thể lẫn tiếng Anh hoặc thuật ngữ, dù không nằm trong JSX tĩnh:
`ex.summary`, `card.title`, `card.alert`, `reasons`, `suggested_action`, `res.answer`, các `toast`.
→ Xử lý ở **prompt/backend** (bắt LLM trả tiếng Việt hướng người dùng; mã lỗi/chẩn đoán chỉ ghi log), **không** vá ở frontend. Giao BA-D-012 (Phượng) + Đông (llm/prompts) + Đức (API error message).

## Đã loại — KHÔNG phải lỗi (giữ nguyên)

- `Inbox`, `Pulse`, `Memory` — **tên sản phẩm/màn**, giữ nguyên (đã thống nhất).
- ~~`update` — thuật ngữ đội đã chọn dùng trong ngữ cảnh này.~~ → **ĐẢO 18/07 (BA Phượng): bỏ "update", thuần Việt hết → "bản cập nhật"** trên UI + "Cập nhật từ {tên}" cho nhãn nguồn. Chỗ cần đổi: meta description, Pulse trống, lỗi Inbox, ô dán Inbox, `_source_label` (pulse.py — Đức). design-system/ + mock KHÔNG đụng (nội bộ).
- `workshop`, `poster`, `volunteer` — quen thuộc trong ngữ cảnh vận hành cộng đồng, giữ.
- Đoạn quote demo `page.tsx:20` ("Community/Design/final") — nội dung **mẫu** sau nút "Dùng update mẫu", ưu tiên thấp; có thể Việt hóa nhẹ ("Nhóm Cộng đồng… nhóm Thiết kế… poster hoàn chỉnh…") nếu còn thời gian.
- Chuỗi không hiển thị: `type="button"`, `variant`, `viewBox`, tên biến, comment — không cần đụng.

## Trạng thái duyệt

| Người | Vai trò | Trạng thái |
|---|---|---|
| Phượng (BA) | **Chốt câu chữ** cuối (BA-D-012) | ✅ **ĐÃ DUYỆT 18/07** — xem BA sign-off dưới |
| Tú (FE) | Áp chữ đã duyệt qua `lib/wording.ts` (biến i18n) | ▶️ chạy được — theo bảng sign-off |
| Nam (Lead) | Quyết mục 15 (gỡ/giữ ô search ⌘K) | ⏳ BA khuyến nghị GỠ (xem dưới) |

## BA sign-off — toàn bộ bảng wording (Phượng, 18/07, BA-D-012)

**Nhóm 🔴 (mục 1–7): DUYỆT nguyên đề xuất.** Tú áp được ngay.
- Mục 1–5 (5 chỗ `e.message`): duyệt 5 câu tiếng Việt thân thiện; đảo logic để **luôn** hiện câu thân thiện, log lỗi gốc qua `console.error`.
- Mục 6 (login): duyệt ánh xạ — sai đăng nhập → *"Email hoặc mật khẩu chưa đúng."*; mặc định → *"Không đăng nhập được, thử lại giúp mình nhé."*
- Mục 7 (`AI: {provider}`): duyệt **bỏ tên provider**, thay bằng *"Đã xử lý tự động"*. Không hiện tên nhà cung cấp/model trên UI (BA-D-012).

**Nhóm 🟡 (mục 8–13): DUYỆT, KÈM SỬA 4 câu gợi ý.**
- ⚠️ **Mục 8–11 (4 câu gợi ý bấm sẵn ở Memory) — KHÔNG dùng đề xuất cũ.** Lý do: 2 câu trỏ vào dữ liệu không có trong seed (*"cản trở mở đăng ký"* = B-01 chưa seed tới khi paste sống theo CR-014; *"giới hạn đăng ký ở 150"* seed không có) → bấm vào bị từ chối oan trước mặt judge. **Thay bằng 4 câu chắc chắn chạy trên seed** (đồng bộ `docs/BA/04` §8):
  1. *"Tại sao chưa đặt in được tài liệu?"*
  2. *"Tại sao workshop dời sang 25/8?"*
  3. *"Ai phụ trách poster?"*
  4. *"Ngọc đang vướng gì?"*
- Mục 12 (placeholder): đổi thành *"Ví dụ: Ai phụ trách poster?"* (dùng câu chắc chạy, không dùng câu B-01).
- Mục 13: duyệt *"Tạo follow-up"* → *"Tạo việc cần làm"*.
- Đưa 4 câu gợi ý vào `wording.ts` key `SEARCH_SUGGESTIONS` để BA quản một chỗ.

**Nhóm 🟢 (mục 14–15):**
- Mục 14 (`Toggle Sidebar`): duyệt *"Mở/thu gọn thanh điều hướng"*.
- Mục 15 (ô search ⌘K của template): **BA khuyến nghị GỠ** — chưa wire vào gì, giữ lại = giả vờ có tính năng, judge bấm thử là lộ (LD-D-003). Quyết cuối là Nam.

**Nội dung động (AI trả về):** câu chốt của BA — mọi `summary/alert/answer/suggested_action` phải **tiếng Việt hướng người dùng**; mã lỗi/tên model chỉ ghi log, không hiện. Xử lý ở prompt (Đông) + API error (Đức), không vá ở frontend. BA sẽ chấm khi review extraction (mục B–C) + acceptance.

**Freeze:** sau khi Tú áp xong + acceptance 21:30 → khóa wording, không sửa trừ lỗi lộ chữ kỹ thuật.

**Quy trình áp:** BA sửa/duyệt cột "đề xuất" → DEV chuyển chuỗi hardcode vào `wording.ts` → thay chỗ dùng bằng key. Nhóm 🔴 (đặc biệt 6 chỗ `e.message` + provider) có thể sửa sớm vì chạm vùng đang nối API (B2 kế hoạch login/gỡ mock) — nhưng **chữ mới vẫn chờ BA chốt**.

## BA sign-off — 2 chuỗi lỗi backend (CR-019, do Đức đề xuất, 18/07)

BA Đinh Thị Ngọc Phượng **DUYỆT** 2 chuỗi lỗi hiển thị:

| # | Vị trí | Chữ chốt cuối |
|---|---|---|
| ① | `backend/app/routers/extract.py:65` | *"Hệ thống đang bận hoặc gặp sự cố khi xử lý. Vui lòng thử lại sau ít phút."* — **đổi** "trích xuất" → "xử lý" cho đỡ kỹ thuật (BA-D-012). Chỉ 1 chỗ, không test khóa → Đức sửa an toàn. |
| ② | `backend/app/main.py:28` + `backend/tests/test_stability.py:62` | *"Hệ thống gặp lỗi ngoài dự kiến. Vui lòng thử lại."* — **giữ nguyên**. ⚠️ test_stability khóa đúng chữ này; đổi thì phải sửa test. |

Chốt 18/07. Đức thực thi thay đổi câu ① (phân vùng backend của Đức).
