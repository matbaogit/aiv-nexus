# CP1 — nộp 11:00 18/07 (DRAFT đêm 18/07, Nam soát lại trước khi nộp)

Nguồn câu chữ: one-liner + pitch 30s trong `guide_line_teams_VAIC_2026.md` — CP1 chỉ cần 4 mục theo bảng mốc (tên, track/problem, mô tả giải pháp, hướng tiếp cận).

## Tên dự án

**AIV Nexus**

## Track / Problem

Track **Đổi mới Sáng tạo** — Track Owner: AI for Vietnam.
Đề bài: *Cross Team Operation Management and Communications.*

## Mô tả giải pháp

AIV Nexus biến update, meeting note và volunteer briefing của AIV thành dữ liệu vận hành có cấu trúc và **có bằng chứng**: mỗi fact AI trích ra đều kèm `source_quote` đối chiếu được với nguồn gốc — không trích được thì không vào hệ thống. Trên nền dữ liệu đó:

- **Pulse** — rule engine tất định (R01–R07) phát hiện blocker xuyên team và dependency rủi ro *trước khi* công việc bị chậm; mỗi cảnh báo kèm trích dẫn nguồn + gợi ý hành động.
- **Memory Search** — volunteer mới tự tra cứu bối cảnh/quyết định bằng ngôn ngữ tự nhiên, câu trả lời luôn dẫn nguồn; không có bằng chứng thì hệ thống **từ chối trả lời** thay vì đoán.
- **Inbox** — paste update là dữ liệu tự vào memory (evidence-gated auto-commit); con người giám sát bằng **hậu kiểm** (sửa/xóa, audit log đầy đủ) thay vì làm cổng chặn thủ công.

AIV Nexus không thay thế cộng tác; nó giữ lại tri thức của cộng đồng và biến tri thức đó thành hành động đúng lúc.

## Hướng tiếp cận

- **AI-native nhưng evidence-first**: LLM chỉ được khẳng định điều chứng minh được từ nguồn (source_quote bắt buộc, null-không-đoán, no-evidence refusal); rủi ro do rule engine tất định tính, AI chỉ giải thích — cùng dữ liệu, cùng kết quả.
- **Kiến trúc**: FastAPI + Postgres 16 (pgvector cho link blocker↔task và dedupe entity) + Next.js; LLM qua adapter đa provider đổi bằng 1 biến env (FPT Serverless Inference là primary theo DoD — đang chạy Gemini tạm trong lúc chờ cấp key), mọi call cache + audit `provider/request_id` làm bằng chứng gọi thật.
- **Triển khai được ngay**: Docker Compose 3 service, seed 1 lệnh, live URL HTTPS `https://aiv-nexus.vaic.matbao.ai` (đang chạy), repo GitHub public tại CP2; kiểm chứng bằng UAT 12 case + acceptance pack trên chính live URL.
- **Pilot rõ ràng**: bắt đầu từ 1 chương trình AIV thật (workshop arc trong demo), đo bằng số thao tác tay/thời gian dựng bức tranh vận hành so với baseline làm tay, mở rộng dần theo team.
