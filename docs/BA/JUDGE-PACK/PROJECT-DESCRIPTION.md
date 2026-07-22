# AIV Nexus — Mô tả dự án

> Bản tự-đứng-được cho **vòng 1 (AI sơ loại)** và giám khảo đọc nhanh. Viết theo đúng 6 tiêu chí chấm. Mọi bằng chứng "đã verify" lấy trực tiếp từ live URL 18/07; mục **CHỜ** là chưa hoàn tất tại thời điểm viết.

**Tên:** AIV Nexus — AI Operations Memory & Blocker Copilot
**Đội:** Eye of the Storm · **Track:** Đổi mới sáng tạo
**Live:** https://aiv-nexus.vaic.matbao.ai — đăng nhập `demo@aiv.org` / `demodemo`

---

## Bài toán (painpoint có thật của một ban tổ chức sự kiện/cuộc thi)

Ban tổ chức một cuộc thi/sự kiện công nghệ vận hành qua **nhiều ban chuyên môn** (Truyền thông · Cộng đồng · Đối tác · Vận hành) chạy song song dưới áp lực deadline. Việc điều phối hiện **thủ công**:
- **Update thủ công:** trạng thái công việc từ nhiều ban gom bằng tay, không chuẩn hoá, không tổng hợp tự động.
- **Blocker chéo ban phát hiện muộn:** một thứ tắc ở ban này chặn việc của ban khác nhưng chỉ lộ ra sau khi đã trễ.
- **Context/quyết định thất lạc:** lý do và bối cảnh nằm rải rác trong chat/email/họp; mỗi ngày phải dựng lại bức tranh từ đầu; phụ thuộc vài cá nhân giữ toàn bộ trong đầu.

*(Kịch bản demo & pilot lấy đúng bối cảnh **BTC Vietnam AI Innovation Challenge 2026** — cuộc thi mà sản phẩm đang dự thi — để bài toán và người dùng là một.)*

## Lời giải — một luồng end-to-end

```
Dán update tự do (tin nhắn thành viên các ban / biên bản họp)
 → AI trích xuất dữ liệu có cấu trúc (task, blocker, decision) kèm TRÍCH DẪN NGUỒN
 → Evidence gate: trích dẫn phải có thật trong nguồn, else loại
 → Tự lưu vào trí nhớ tổ chức (người hậu kiểm sửa/xóa, có audit)
 → Rule engine tất định (R01–R07) gắn cờ rủi ro, mỗi cờ có bằng chứng + việc cần làm
 → Memory Search: hỏi tiếng Việt → trả lời kèm nguồn; không có bằng chứng → TỪ CHỐI
```

**Không phải chatbot.** Trí nhớ có kiểu dữ liệu + bắt buộc dẫn nguồn; rủi ro do **luật tất định** sinh ra, AI chỉ giải thích — không phán đoán cái quan trọng.

---

## Đáp ứng 6 tiêu chí

### ① Chất lượng triển khai kỹ thuật (20đ)
Live URL HTTPS chạy từ mạng ngoài; **208 test** trên Postgres thật; seed idempotent + reset 1 lệnh; bảo mật đã siết (DB không mở public, secret qua env, giới hạn input). Stack: FastAPI + Postgres 16 (pgvector) + Next.js + LLM adapter, Docker Compose, Traefik. → chi tiết [01_technical.md](01_technical.md).

### ② Kiến trúc AI-Native & Đổi mới (20đ)
AI ở đúng chỗ nó giỏi (đọc free-text → JSON có kiểu; giải thích). Quyết định rủi ro là **luật tất định** — cùng dữ liệu ra cùng kết quả, có test. Đổi mới: **evidence-gated auto-commit** (typed output qua schema + có trích dẫn thật thì tự lưu, người hậu kiểm); **adapter đa provider** đổi 1 biến env; **vector chỉ để LIÊN KẾT** blocker↔task và gộp thực thể, không tạo sự thật. → [02_ai_architecture.md](02_ai_architecture.md).

### ③ Khả thi kinh doanh & Lộ trình Pilot (20đ)
ROI đo có kiểm soát: cùng bộ dữ liệu tuần 14 nguồn — làm tay **~21 phút / 53 thao tác** (ước lượng op-count, dải 16–32, mức sàn) vs dùng Nexus **~1.3 phút** (đo thật, 41 call) → giảm **~16×**, chép tay về **0**. Pilot 3 tháng với chính **Ban tổ chức VAIC** (đơn vị ra đề — cũng là người dùng đầu tiên): tháng 1 một kỳ sự kiện → tháng 2 ba ban → tháng 3 đo lại KPI. Chi phí vận hành **ước tính ~$25–40/tháng ở quy mô ~100 người điều phối** (Gemini 3 Flash + Embedding 2 theo lượt + 1 VPS). → [03_business_pilot.md](03_business_pilot.md).

### ④ UX AI-Native & Tư duy thiết kế (15đ)
Người dùng không phải học AI — **dán tin nhắn như vẫn dán**, AI tự cấu trúc hoá và lưu, không bắt điền form. 3 màn đúng 3 painpoint (Inbox / Pulse / Memory), không dashboard thừa. Câu từ chối lịch sự; chữ thuần Việt, không lộ thuật ngữ kỹ thuật. → [04_ux.md](04_ux.md).

### ⑤ An toàn AI, Grounding & Độ tin cậy (15đ) — mạnh nhất, chứng minh sống
Không có bằng chứng thì **từ chối** (đã test live: hỏi câu không có dữ liệu → "Chưa tìm thấy bằng chứng phù hợp"). Mọi fact truy về nguồn (`source_quote` verbatim). Nguồn bất biến; mọi sửa/xóa có audit append-only. AI không tự nhắn / không đổi ưu tiên / không giao việc. → [05_safety.md](05_safety.md).

### ⑥ Trình bày & Bảo vệ giải pháp (10đ)
Pitch 4' theo một câu chuyện (trang Thể lệ & FAQ chưa live chặn 3 việc 3 team → radar báo High → tra cứu → từ chối); Q&A chuẩn bị 3 câu chắc bị hỏi; có phương án dự phòng nếu live lỗi. → [06_presentation.md](06_presentation.md). **CHỜ video + slide (19/07).**

---

## Ranh giới trung thực (nói rõ khi pitch)
- Dữ liệu demo là **synthetic** (dựng từ thông tin công khai `vietnamaichallenge.com` + số liệu vận hành hư cấu) — data thật chỉ vào pilot khi có consent.
- Chưa làm (roadmap): tích hợp Slack/Notion thật, gửi thông báo, đăng nhập/phân quyền đầy đủ.
- Số baseline là **mức sàn** (người đo đã thấy trước một phần dữ liệu) — người thật chưa quen sẽ chậm hơn.
