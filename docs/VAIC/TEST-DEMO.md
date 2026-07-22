# TEST-DEMO — kế hoạch test theo bối cảnh demo (seed 07_vaic_story — BTC VAIC 2026) · Lead 18/07 đêm

> **KQ verify data demo (Nam chạy live 19/07 00:30):** 3 mẫu thử Nạp thông tin đã chuẩn theo
> seed VAIC — Mẫu "update tuần" & "biên bản họp": TOÀN BỘ task/quyết định/blocker TÁI DÙNG bản
> seed (badge "Đã có trong kho", 0 nhân bản) + reverse-link 1.0. Mẫu poster/standee: tạo 1 task
> mới + merge blocker seed + 5 link — **paste 1 lần/lượt demo** (LLM đặt tên biến thể nhẹ, guard
> exact-title không gộp bản paraphrase — chấp nhận, reset trước quay là sạch). 4/4 câu gợi ý
> Tra cứu trả lời CÓ evidence trên seed. Smoke đổi content sang câu chuyện VAIC (tái dùng, 0
> record mới — trước đây mỗi lần deploy bơm chuyện workshop cũ vào DB). Đã dọn: person
> "SmokeTest", owner "Vy 123"→"Vy", blocker/task rác test. ⚠ Chuyển Phượng soát seed: 2 blocker
> Circle gần trùng khác owner ("Quản trị nền tảng Circle" vs "bên quản trị Circle") + person
> "nhóm Vận hành"/"Minh" không có task.

Chạy TRÊN LIVE `https://aiv-nexus.vaic.matbao.ai` sau mỗi deploy và TRƯỚC khi quay video.
Ritual: `make reset` (chỉ trước phiên demo/quay, KHÔNG chạy giữa lúc người khác đang test) → chờ healthcheck ~10s → login demo. Ghi PASS/FAIL từng dòng — Tú (UX) + Phượng (wording) tick.

## T1 — Vai Quản lý (luồng chính)

| # | Bước | Kỳ vọng | P/F |
|---|---|---|---|
| 1 | Login → vai "Quản lý" | Nav: Tổng quan · Quản lý công việc · Dữ liệu{Nạp thông tin, Kho, Tra cứu} | |
| 2 | Tổng quan | **Banner "Sự kiện đang chạy — AIV GenAI Community Workshop"** + đếm ngày + KPI sống (cùng banner với vai volunteer) | |
| 3 | Nạp thông tin: paste chat Zalo mẫu (template dài) | Đầu việc/blocker/quyết định + quote; badge Đã lưu · gemini | |
| 4 | Nhìn blocker vừa trích | **"🔗 Tham chiếu task trong kho: <tên task> · N%"** — luồng Lead: AI tìm đầu việc → reference chính xác PHẢI THẤY ĐƯỢC (link rỗng → khối ẩn, không vỡ); chip bấm được → mở đúng bản ghi ở Kho (viền nổi) | |
| 4b | Nhắn 1 task trùng việc blocker cũ đang chặn (vd "Em nhận việc đặt in tài liệu") | Chiều NGƯỢC: dưới task hiện **"⛔ Đang bị chặn bởi: <blocker> · do <ai>"** (chip bấm → Kho); blocker chặn ≥2 việc → dòng đỏ "đang ảnh hưởng N việc"; blocker trùng bản cũ → badge "Đã có trong kho ↗", KHÔNG có nút ✕ | |
| 4c | Blocker thiếu thông tin → bấm ✎ | Form bổ sung bên giữ điều kiện + hạn → "Bổ sung & xác nhận" → lưu (hậu kiểm, audit record_updated) | |
| 5 | 📎 upload file .txt biên bản họp | Text đổ vào ô nhập + dòng "sẽ lưu dưới nguồn Biên bản họp"; gửi → nguồn hiển thị "Biên bản họp"; file .pdf/quá 200KB → báo lỗi tử tế | |
| 6 | Sửa 1 task (✎) + Gỡ 1 record | Lưu/biến mất; reload còn đúng; Kho/Pulse phản ánh | |
| 7 | Quản lý công việc (Pulse) | Card mọc từ update vừa nạp; banner "đã quét lúc HH:MM"; **để yên 60s → tự quét lại, không bấm gì** | |
| 8 | "Giao follow-up" trên card blocker | Modal **ĐÃ ĐIỀN SẴN** người nhận (= bên giữ điều kiện) + hôm nay→mai → 1 click Giao → toast; reload còn action | |
| 9 | Kho dữ liệu | 7 tab có data; tab Phụ thuộc khớp link thật; Persons/Teams có "Tự động tạo"; nút "Tra cứu trong kho →" sang Tra cứu | |
| 10 | Tra cứu | 2 câu gợi ý → trả lời + source card mở được; 1 câu vô tri → refusal ĐÚNG NGUYÊN VĂN | |

## T2 — Vai Volunteer (giả lập phân quyền)

| # | Bước | Kỳ vọng | P/F |
|---|---|---|---|
| 1 | Header bấm "Volunteer" | **Layout đổi ngay**: nav CHỈ còn "Sự kiện & việc của tôi", tự chuyển về trang đó | |
| 2 | Trang volunteer | Banner sự kiện + chọn "Bạn là ai" (tên thật từ kho) → "Việc của tôi" đúng owner; **KHÔNG có nút sang Memory/Kho** (Lead bỏ — RAG scope roadmap) | |
| 3 | Checklist 5 bước | Tick được, đếm N/5; wording không trỏ trang manager | |
| 4 | Gõ thẳng URL /pulse hoặc /repository | **Bị đưa về "Sự kiện & việc của tôi"** (RoleGuard); không loop | |
| 5 | Bấm lại "Quản lý" | Layout đầy đủ trở lại, về Pulse | |

## T3 — Biên & sự cố (trích từ DEMO-FEAT)

- Extract 503 (LLM bận): 1 câu tiếng Việt, KHÔNG stacktrace; kiểm Inbox trước khi paste lại.
- Chưa login mà curl endpoint ghi → 401; trang → redirect /login.
- Badge MOCK: KHÔNG xuất hiện ở bất kỳ màn nào.
- Sau `make reset`: persons sạch (hết record probe), Pulse về bộ card seed chuẩn.

Kết quả lần chạy: ngày __ giờ __ · người test __ · FAIL nào → ghi vào phiếu người own phần đó.
