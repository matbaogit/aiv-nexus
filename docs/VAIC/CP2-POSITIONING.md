# CP2 — Positioning & Q&A phòng thủ (Lead review 18/07 chiều)

> Nguồn: PHANTICHDEBAI.MD (3 trụ cột painpoint) + RUBRIC.md (6 tiêu chí/100đ)
> + hiện trạng live aiv-nexus.vaic.matbao.ai. Codex (GPT-5.5) đã phản biện 1 vòng
> — các điều chỉnh "claim hygiene" bên dưới là từ vòng đó, đã đối chiếu code thật.

## 1. Blocker-first, không phải task-management tool — ỔN, định vị chủ động

- Đề bài không đòi task-management; trụ cột đau nhất là **blocker muộn + trôi context**.
  Mục IV.2 đề bài còn cảnh báo ngược: bắt volunteer điền form phức tạp là họ bỏ.
- Hệ thống KHÔNG PHẢI không có task: có task registry **AI tự trích** (status/owner/
  deadline + source_quote), hậu kiểm sửa/xóa, giao việc từ risk card (POST /actions
  + task_patch atomic), progress ở Kho dữ liệu. Đủ để blocker có chỗ reference.
- Câu định vị (đã hạ claim theo codex): *"AIV Nexus không thay Trello/Notion — nó là
  **pipeline ingest sẵn sàng tích hợp**: hôm nay chứng minh bằng chat mô phỏng Zalo +
  upload meeting note, connector thật là bước pilot."* KHÔNG nói "đứng trên các kênh
  sẵn có" như đã-tích-hợp.
- Giám khảo hỏi "tạo task tay ở đâu?" → nạp bằng ngôn ngữ tự nhiên qua khung chat
  (Minimal Effort) + nút Giao việc từ risk card. KHÔNG chê "task-management là
  commodity" — chỉ nói mình chọn đầu tư vào chỗ đề bài đau nhất.

## 2. MVP hẹp NGANG, sâu DỌC — không thu hẹp quá

Mỗi trụ cột painpoint có 1 lát cắt end-to-end demo được:

| Trụ cột đề bài | Lát cắt live |
|---|---|
| Cập nhật tiến độ thủ công | Extract từ chat/note → auto-commit → Pulse tổng hợp (cập nhật **sau mỗi lần nạp**, poll 60s — không claim "real-time streaming") |
| Blocker phát hiện muộn | Rule engine R01–R07 + blocker↔task 2 chiều + chuông thông báo in-app (từ rule engine — KHÔNG claim push ra Zalo) |
| Trôi quyết định / onboarding | Decision log + Memory search citation-gate (không evidence = từ chối) + trang volunteer "Sự kiện & việc của tôi" |

- Thiếu so với "What Is Needed": connector thật, RBAC thật, multi-project, weekly
  digest → **pilot plan có KPI** (mục 5), không phải lỗ hổng demo.
- Kết luận: KHÔNG mở rộng tính năng giờ chót. Thời gian còn lại = claim hygiene +
  kịch bản demo 1 câu chuyện + UAT + README.

## 3. Onboarding volunteer — KHÔNG cần tạo tài khoản, không tốn thêm thời gian

- Role switch Quản lý/TNV = **giả lập client-side phục vụ demo** (nói rõ chữ này khi
  present — demo-mode, không phải kiến trúc pilot). "Bạn là ai" = chọn tên từ Person
  đã có, không phải account.
- Volunteer chỉ ĐỌC → không cần login (demo-mode READ public). WRITE mới cần session.
- Triết lý đúng đề bài: turnover cao → càng ít bước setup càng tốt; pilot thật đi
  theo hướng hệ thống đến chỗ volunteer đang ở (Zalo bot) thay vì bắt họ tạo account.
- Phòng thủ câu hỏi an toàn: impersonation/audit-attribution/revoke khi volunteer
  rời → trả lời thẳng "demo-mode; pilot cần membership + scope + revoke, nằm trong
  pilot plan" — KHÔNG claim magic-link giải quyết hết phân quyền.

## 4. Góc nhìn quản lý vận hành — đủ cho demo, chưa đủ vận hành thật (nói thẳng)

Đã có: single source of truth · cảnh báo sớm tất định · **audit event log
append-only** (record nghiệp vụ sửa/xóa được nhưng mọi thay đổi ghi vết — diễn đạt
đúng như vậy, đừng nói gọn "audit bất biến") · hậu kiểm · giao việc 1-click ·
onboarding self-serve.

Gap ops manager sẽ hỏi (trả lời thành thật + chỉ vào pilot plan):
- AI trích sai ai chịu? → hậu kiểm PATCH/DELETE + audit; SLA soát lại = quy trình pilot.
- Người nhận việc có biết không? → chưa có push ra kênh ngoài (Zalo bot = pilot tuần 1).
- Ack/escalation, blocker khi nào đóng, cảnh báo lặp/fatigue, dedupe đa nguồn,
  quyết định mới phủ định quyết định cũ, PII/retention, multi-project isolation
  → đều là câu chuyện pilot, KHÔNG claim đã có.

## 5. Pilot card (đưa vào slide Kinh doanh & Pilot — roadmap suông không ăn điểm)

**1 chapter AIV · 2 tuần · ~12 volunteer + 2 quản lý.**
- Tuần 1: Zalo bot đọc 1 chiều (ingest thật thay chat mô phỏng).
- Tuần 2: digest tuần tự động từ Pulse.
- KPI đo (có baseline trước pilot): thời gian tổng hợp báo cáo tuần (baseline ~2h →
  mục tiêu <15'), thời gian từ lúc blocker xuất hiện trong chat → được gắn cờ
  (baseline: họp tuần kế tiếp → mục tiêu <24h), thời gian người mới tìm 1 quyết định
  cũ (baseline: hỏi miệng → mục tiêu <2').

## 6. Checklist <1h trước CP2 (claim hygiene — không code feature)

- [ ] Slide/bảng **LIVE / DEMO-MÔ-PHỎNG / ROADMAP** cho từng thành phần (Zalo =
      mô phỏng, role switch = demo-only, connector xám = roadmap, RBAC = chưa có).
- [ ] Sửa wording slide: "notification" → "rủi ro nổi lên ở Pulse + chuông in-app";
      "real-time" → "sau mỗi lần nạp"; "tích hợp Zalo" → "mô phỏng, pipeline sẵn sàng".
- [ ] Demo 3–4' MỘT câu chuyện xuyên suốt: nạp chat → blocker được gắn cờ + link
      task → giao việc từ card → hỏi Memory ra quyết định cũ có trích dẫn → hỏi câu
      không có evidence → từ chối → sửa hậu kiểm → audit.
- [ ] Chạy TEST-DEMO T1/T2 trên data sạch cố định; chụp ảnh/quay dự phòng phòng khi
      live/Gemini lỗi lúc chấm.
- [ ] README + acceptance + secret-scan → public repo (như kế hoạch).
