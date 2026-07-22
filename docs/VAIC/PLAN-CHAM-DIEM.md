# Plan tối ưu điểm theo rubric BTC (Nam chốt chiều 18/07)

Nguồn: ảnh rubric BTC — **3 vòng**: (1) AI sơ loại TỰ ĐỘNG mọi bài nộp → (2) Giám khảo chấm top 30–40 → (3) Demo Day top 10, pitch **4' + 2' Q&A**. **6 tiêu chí / 100đ.**

⚠ Insight vòng 1: bài bị **AI đọc và sàng lọc tự động** trước khi người thấy — README + project description phải có cấu trúc rõ, từ khóa khớp 6 tiêu chí, số liệu đo được. Viết đẹp cho người mà mơ hồ với máy là rớt từ vòng gửi xe.

## Trạng thái theo tiêu chí + việc còn lại

### 1. Chất lượng triển khai kỹ thuật — 20đ (đang MẠNH)
Có: live URL HTTPS + login demo · 82 test PG thật · seed idempotent + reset 1 lệnh · API-FLOW.md · security review đã siết (DB port, secret, input limits).
Việc: **[Nam] README hoàn chỉnh tối nay** (setup từ zero + env + demo credential + kiến trúc Đức viết) · **[Lâm] fix retrieval Q3** (UAT-08 là bằng chứng chấm) · **[Phượng] UAT 12 case chạy + ghi pass/fail 19/07 sáng** — bảng kết quả thật là điểm, không phải lời hứa.

### 2. Kiến trúc AI-Native & Đổi mới sáng tạo — 20đ (có hàng, chưa kể chuyện)
Có: adapter đa provider đổi 1 biến env · evidence-gated auto-commit + hậu kiểm (đảo guardrail có chủ đích — CR-015) · pgvector linking/dedupe entity · rule engine tất định + AI chỉ giải thích · prompt registry có version/gate.
Việc: **[Nam+Đức] 1 trang "AI-Native Architecture" trong README/description** (diagram: nguồn → extract → evidence gate → memory → rule engine/pulse → search; chỗ nào LLM, chỗ nào tất định, vì sao) — giám khảo phải NHÌN THẤY kiến trúc trong 30 giây.

### 3. Tính khả thi kinh doanh & Lộ trình Pilot — 20đ (⚠ YẾU NHẤT — 20đ đang bỏ trống)
Có: 1 đoạn pilot trong CP1 draft.
Việc: **[Đức] BASELINE TỰ ĐỘNG (CR-026)** — script đọc fixture seed tính phía làm-tay (4 class, hệ số giả định minh bạch) + bấm giờ THẬT extract/pulse/search trên live → xuất `docs/VAIC/BASELINE.md` → **[Phượng+Nam] slide ROI**: "X phút thao tác tay → Y giây với Nexus" + pilot 3 tháng: tháng 1 một chương trình AIV thật → tháng 2 mở rộng 3 team → tháng 3 đo lại chỉ số; chi phí vận hành ~$X/tháng (Gemini/FPT + 1 VPS). Số thật > lời hay.

### 4. UX AI-Native & Tư duy thiết kế — 15đ
Có: 3 màn đúng painpoint · auto-commit UX (paste là xong, không form) · refusal hiện tử tế · wording Việt hoá có quy trình (CR-019).
Việc: **[Tú] flip seam + badge resilience + áp wording Phượng chốt trước freeze 20:00** · **[Phượng] chốt chữ trưa nay** · điểm kể chuyện: "người dùng không phải học AI — dán tin nhắn như vẫn dán".

### 5. An toàn AI, Grounding & Độ tin cậy — 15đ (MẠNH NHẤT — phải phô ra)
Có: source_quote bắt buộc + evidence gate 2 lớp · no-evidence refusal (Q6) · audit append-only + immutability trigger PG · hậu kiểm sửa/xóa có vết · fail-soft toàn tuyến · citation ⊄ evidence → refuse.
Việc: **[Nam+Phượng] script trả lời "AI sai thì sao?"** (demo sống: sửa/gỡ record hậu kiểm + audit hiện vết) · **[Tú] demo Q6 trong video** — cảnh máy TỪ CHỐI trả lời là cảnh đắt giá nhất · slide guardrail 1 trang.

### 6. Trình bày & Bảo vệ giải pháp — 10đ
Việc: **[Tú] video ≤5' theo demo story 19/07 sáng** (mở màn paste sống U-01 → card R02 mọc → search → Q6 refusal) · **[Nam] pitch 4' đúng nhịp**: painpoint 30s → demo 2' → guardrail 45s → pilot/ROI 45s · **[Nam+Phượng] đề cương Q&A 2'**: 3 câu chắc bị hỏi — "AI sai thì sao" (hậu kiểm+audit) · "khác gì Notion/Slack+GPT" (evidence-gated memory + rule tất định, không chatbot) · "dữ liệu thật thì sao" (synthetic seed, immutable source, pilot mới dùng data thật có consent).

## Thứ tự hôm nay (khớp mốc cũ)
1. Trưa→chiều: Phượng duyệt seed → Đức đo baseline (mở khóa tiêu chí 3) · Lâm fix Q3 · Tú seam+wording.
2. Trước 20:00 freeze: README + AI-Native page (Nam/Đức) — cũng là nguyên liệu vòng 1 AI sơ loại.
3. 21:30 acceptance → ghi bảng kết quả vào README (tiêu chí 1).
4. 19/07 sáng: **UAT 12 case TRƯỚC → quay video CÁC FLOW ĐÃ PASS** + project description chốt theo đúng 6 mục rubric → nộp 11:00.

## Điều chỉnh sau phản biện codex (Nam giữ các điểm sau)

- **Định nghĩa freeze cho rõ**: 20:00 là **CODE freeze** (backend/FE). Docs/README/description/slide là submission artifact — được sửa tới lúc nộp. Hết mâu thuẫn lịch.
- **No-go gate 19:00** cho 2 fix muộn: Q3 retrieval (Lâm) và seam+wording (Tú) — 19:00 chưa xanh thì bỏ fix, demo theo luồng đã chạy được; không đánh đổi luồng mạnh lấy fix muộn.
- **Deadline cắt cho baseline: 18:00 hôm nay.** CR-026: baseline là SCRIPT tự động (hệ số giả định khai báo rõ trong output) — script chưa xong trước cắt thì lấy công thức tính tay 1 lần từ chính các hệ số đó; cấm placeholder X/Y trong bài nộp.
- **Bổ sung owner thiếu**: **[Đông]** viết ½ trang guardrail/threat-model cho tiêu chí 5 (evidence gate 2 lớp, escape XML chống injection DISP-10, citation⊄evidence→refuse, secret qua env — toàn thứ ĐÃ CÓ, chỉ kể ra) + 1 câu chứng minh adapter đổi provider bằng bằng chứng audit (`provider` field 2 giá trị khác nhau trong cùng ngày). **[Nam]** là người bấm nộp; **[Phượng]** checker chéo link/credential/độ dài video-pitch đối chiếu rule BTC trước khi bấm.
- **Tiêu chí 3 thêm 3 dòng**: chủ pilot = chính AIV (track owner ra đề); KPI pilot thành công (thời gian dựng bức tranh vận hành, số blocker phát hiện sớm, % câu search có nguồn); data thật chỉ vào pilot khi có consent — synthetic của bản demo ghi rõ là synthetic.
- **Tiêu chí 6 thêm phương án dự phòng**: video demo + screenshot làm fallback nếu live lỗi giữa pitch, kèm 1 câu chuyển cảnh soạn sẵn; project description viết TỰ ĐỨNG ĐƯỢC (vòng 1 AI có thể không mở README/diagram/video).
- **Checklist nộp bài (Nam chạy trước khi bấm)**: URL mở được ở incognito + login bằng credential trong README · seed sạch (`make reset`) · video/link public · README hết TODO/placeholder · description chứa đủ tên 6 tiêu chí · đối chiếu lại giới hạn video ≤5' (nộp) vs pitch 4'+2' (Demo Day) trong rule BTC.
