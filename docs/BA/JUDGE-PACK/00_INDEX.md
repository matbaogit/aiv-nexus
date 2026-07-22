# AIV Nexus — Bộ tài liệu cho Giám khảo (Judge Pack)

> **AI Operations Memory & Blocker Copilot** — biến update rời rạc thành trí nhớ tổ chức có bằng chứng và cảnh báo rủi ro đúng lúc, cho **ban tổ chức sự kiện/cuộc thi công nghệ nhiều ban chuyên môn** (đúng bối cảnh **BTC VAIC 2026** — Truyền thông · Cộng đồng · Đối tác · Vận hành).

**Đội:** Eye of the Storm · **Track:** Đổi mới sáng tạo · **Ngày:** 18/07/2026

---

## 🔗 Truy cập nhanh

| Mục | Link |
|---|---|
| **Mô tả dự án (đọc trước)** | [PROJECT-DESCRIPTION.md](PROJECT-DESCRIPTION.md) — bản tự-đứng-được cho vòng 1 AI |
| **Live URL** | https://aiv-nexus.vaic.matbao.ai |
| **Đăng nhập demo** | `demo@aiv.org` / `demodemo` |
| **Repository** | github.com/namlt/aiv-nexus (private — tài khoản BTC đã được mời quyền truy cập) |
| **Video demo** | _CHỜ — 19/07 sáng_ |

## Một luồng end-to-end (giải trực tiếp 3 painpoint của đề)

```
Dán update tự do → AI trích xuất có cấu trúc (kèm trích dẫn nguồn)
→ Evidence gate + tự lưu vào trí nhớ → Rule engine gắn cờ rủi ro (R01–R07)
→ Pulse hiển thị thẻ rủi ro có bằng chứng → Memory Search trả lời kèm nguồn / từ chối khi không có
```

Painpoint đề bài → lời giải:
- **Update thủ công** → AI Update Inbox (dán là xong, không form).
- **Blocker phát hiện muộn** → Blocker Radar (7 luật tất định + AI giải thích).
- **Context/quyết định thất lạc** → Memory Search có nguồn, không bịa.

---

## 6 tiêu chí → tìm bằng chứng ở đâu

| # | Tiêu chí | Điểm | Trạng thái hệ thống | File |
|---|---|---:|---|---|
| ① | Chất lượng triển khai kỹ thuật | 20 | ✅ mạnh (live + 208 test + README hoàn chỉnh) | [01_technical.md](01_technical.md) |
| ② | Kiến trúc AI-Native & đổi mới | 20 | ✅ đáp ứng (rule tất định + AI giải thích + adapter đa provider) | [02_ai_architecture.md](02_ai_architecture.md) |
| ③ | Khả thi kinh doanh & Pilot | 20 | ✅ baseline đã đo (~21 phút → ~1.3 phút, ~16×) · pilot 3 tháng | [03_business_pilot.md](03_business_pilot.md) |
| ④ | UX AI-Native & tư duy thiết kế | 15 | ✅ đáp ứng (3 màn, auto-commit, refusal tử tế) | [04_ux.md](04_ux.md) |
| ⑤ | An toàn AI, Grounding, độ tin cậy | 15 | ✅ **mạnh nhất — chứng minh sống** | [05_safety.md](05_safety.md) |
| ⑥ | Trình bày & bảo vệ giải pháp | 10 | ⚠️ pitch/Q&A có khung · video CHỜ | [06_presentation.md](06_presentation.md) |

## 3 câu chốt (đọc nhanh trong 20 giây)

1. **Không phải chatbot.** Trí nhớ tổ chức có kiểu dữ liệu + bắt buộc trích dẫn nguồn; cảnh báo rủi ro do **luật tất định** sinh ra, AI chỉ giải thích — không phán.
2. **Không bịa.** Câu hỏi không có bằng chứng → hệ thống **từ chối** thẳng, không đoán. (Xem ⑤ — test sống được.)
3. **Người vẫn kiểm soát.** Nguồn bất biến, mọi thay đổi có audit; AI không tự nhắn/không tự đổi ưu tiên/không tự giao việc.

---

---

**Nguồn rubric:** 6 tiêu chí + điểm theo bộ chuẩn `docs/VAIC/RUBRIC.md` (Nam chốt). Bộ "Deployment 15% / Startup potential" cũ đã lỗi thời — Judge Pack này bám bộ 100đ.

> Trạng thái điền: bằng chứng "đã verify" là kết quả gọi trực tiếp live URL 18–19/07; test count = suite `test_pg.sh` chạy 19/07 (208 pass). Mục **CHỜ** duy nhất còn lại: video demo (19/07 sáng). **Không đặt số giả.**
