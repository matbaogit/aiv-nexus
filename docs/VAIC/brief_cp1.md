# Brief CP1 — AIV Nexus (NGUYÊN VĂN đã nộp BTC 18/07 11:00)

> Đây là **cam kết đã nộp**. Pitch, demo script, cut-line và acceptance phải đối chiếu file này:
> không demo/claim thứ không có, và thứ đã hứa mà thiếu thì phải có mặt tối thiểu hoặc nói "roadmap".
> Scope kỹ thuật chi tiết vẫn theo `MVP.md` + `docs/BA/`.

---

AIV Nexus là trợ lý AI cho tổ chức có nhiều team và lực lượng volunteer thay đổi liên tục. Hệ thống giúp tự động biến weekly updates, meeting notes và các trao đổi công việc thành dữ liệu vận hành có cấu trúc: tiến độ, công việc, người phụ trách, deadline, blocker, dependency và quyết định kèm nguồn dẫn. Thay vì chờ đến cuộc họp tuần mới phát hiện vấn đề, AIV Nexus chủ động phát hiện các tín hiệu rủi ro như task gần hạn chưa cập nhật, dependency đang chặn nhiều đầu việc, hoặc blocker lặp lại ở nhiều team. Sau đó, hệ thống đề xuất hành động cụ thể: ai cần phản hồi, việc nào cần ưu tiên và phương án giảm rủi ro. Người dùng cũng có thể hỏi bằng ngôn ngữ tự nhiên, ví dụ: "Điều gì đang chặn workshop tháng 8?" hoặc "Tại sao team quyết định tổ chức offline?". AI chỉ trả lời dựa trên update, meeting note và decision record đã được lưu; nếu không có bằng chứng, hệ thống trả lời rõ: "Chưa tìm thấy dữ liệu phù hợp."

**Dành cho ai**
- Team Lead/Program Manager: theo dõi tiến độ liên team, phát hiện blocker sớm và giảm thời gian tổng hợp báo cáo.
- Core team: tra cứu quyết định, bối cảnh và trách nhiệm mà không cần hỏi lại người đang nắm thông tin.
- Volunteer mới: onboard nhanh, hiểu dự án đang làm gì, ai phụ trách và các quyết định trước đó.
- Ban điều hành AIV: có một bức tranh vận hành minh bạch, không phụ thuộc vào trí nhớ của một vài cá nhân.

**Điểm khác biệt** — AIV Nexus không chỉ là chatbot hỏi đáp tài liệu hay dashboard quản lý task:
- Tự động cấu trúc hóa thông tin: AI đọc update/meeting note tự do và trích xuất task, blocker, decision, owner, deadline cùng đoạn nguồn liên quan.
- Institutional memory có bằng chứng: mỗi câu trả lời về quyết định hoặc lịch sử đều đi kèm nguồn; không có nguồn thì không suy đoán.
- Phát hiện blocker chủ động: dùng rule engine để phát hiện task quá hạn, cập nhật bị stale và dependency rủi ro; AI giải thích tác động và đề xuất hành động.
- Human-in-the-loop: người dùng review thông tin AI trích xuất trước khi lưu thành dữ liệu tổ chức.
- Tập trung vào hành động: từ một update rời rạc, hệ thống tạo được risk, owner và next action thay vì chỉ tóm tắt nội dung.

---

## Ghi chú đối chiếu hệ thống thật (Lead, 18/07 chiều)

| Brief hứa | Hệ thống | Cách nói khi demo/pitch |
|---|---|---|
| Review trước khi lưu | Auto-commit sau validate + quote; **sửa/xóa được ngay** trên Inbox, audit đầy đủ | "Mọi record AI trích đều review, sửa, xóa được — hệ thống ghi vết đầy đủ." Demo BẮT BUỘC có cảnh sửa/xóa → Pulse đổi. KHÔNG nói "duyệt trước khi lưu" |
| Blocker lặp lại ở nhiều team | Dedupe tự gộp update từ nhiều team về MỘT blocker | Điểm khác biệt số 1 của demo — paste 2 update 2 team |
| AI giải thích tác động | Chưa có (`ai_explanation` trống) | KHÔNG claim; nếu bị hỏi → "roadmap" |
| "Chưa tìm thấy dữ liệu phù hợp" | Câu chuẩn hệ thống: "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có." | Deck/video quote đúng câu hệ thống |
| 2 câu hỏi mẫu (workshop tháng 8, offline) | Seed + câu gợi ý Memory phải trả lời được cả 2 kèm nguồn | Đưa vào bộ câu demo |
