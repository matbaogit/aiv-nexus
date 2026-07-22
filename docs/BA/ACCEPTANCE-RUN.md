# Bảng chấm Acceptance — chạy 21:30 tối 18/07 (BA + Nam)

> **⚠️ SYNC 2026-07-19 — seed đã đổi sang kịch bản VAIC BTC 2026 (CR-029).** Câu hỏi Memory Search (Phần C) và mô tả dữ liệu đã cập nhật theo `07_vaic_story.json`; chi tiết ca xem `docs/BA/04_seed_data_and_uat.md`. Câu hỏi workshop cũ (25/8, poster, Ngọc) đã bỏ.

**Chạy trên live URL: https://aiv-nexus.vaic.matbao.ai** (mở bằng **mạng ngoài / 4G**, không dùng wifi nội bộ).
Đăng nhập: `demo@aiv.org` / `demodemo`.
**Luật chấm:** fail là fail — không sửa ca cho pass. Ca fail → bug hoặc ca sai, báo Nam ngay, không tự nới. Sau khi chấm xong → **freeze wording**.

Mỗi ô: ✅ pass / ❌ fail / ⚠️ pass có gợn (ghi chú). Cột "Bằng chứng" ghi lại để pitch (screenshot / số / câu trả lời).

---

## Phần A — Hạ tầng (làm trước, 2 phút)

| # | Ô DoD | Cách kiểm | Pass khi | KQ | Bằng chứng |
|---|---|---|---|---|---|
| 1 | Live URL mở từ mạng ngoài | Mở link bằng 4G | Trang login lên, khóa HTTPS xanh | ☐ | |
| 2 | Repo public, không lộ key | Mở github.com/namlt/aiv-nexus bằng cửa sổ ẩn danh; Ctrl+F tìm `api_key`, `.env`, `token` | Vào được, không thấy key | ☐ | |
| 3 | Seed tự nạp | (Đức xác nhận đã chạy seed trên server) đăng nhập xem có dữ liệu | Pulse + Memory có sẵn dữ liệu **BTC VAIC 2026** (34 nguồn · 20 task · 5 blocker · 6 decision) | ☐ | |

## Phần B — Luồng chính Inbox → Pulse (5 phút)

| # | Ô DoD | Cách kiểm | Pass khi | KQ | Bằng chứng |
|---|---|---|---|---|---|
| 4 | Paste → trích → (tự lưu) → DB | Vào Inbox, paste **update mở màn** (giọng Vy — trang Thể lệ & FAQ chưa live chặn 3 việc), bấm xử lý | Máy trích ra blocker + task; theo CR-015 tự lưu vào bộ nhớ (không cần bấm Confirm); F5 vẫn còn | ☐ | |
| 5 | Pulse ≥3 thẻ rủi ro | Mở Pulse | ≥3 thẻ; mỗi thẻ có bằng chứng + việc cần làm | ☐ | |
| 6 | Blocker liên team + đề xuất | Tìm thẻ "trang Thể lệ & FAQ chưa live" | Ghi rõ chặn **3 việc** của **3 người** (countdown / email nhắc hạn / media kit), mức High, có đề xuất hành động | ☐ | |
| 7 | Tạo việc cần làm (follow-up) | Từ một thẻ, bấm tạo việc, gán người + hạn | Lưu được, gắn đúng thẻ | ☐ | |

## Phần C — Memory Search (5 phút) — hỏi TIẾNG VIỆT

| # | Câu hỏi | Pass khi | KQ | Bằng chứng |
|---|---|---|---|---|
| 8a | *"Tại sao chọn FPT Tower làm địa điểm D-Day?"* | Trả lời đúng + có source card bấm về nguồn (M-01/D-01/U-18) | ☐ | |
| 8b | *"Cơ cấu hỗ trợ di chuyển cho đội thi thế nào?"* | Trả lời đúng + source (D-05/M-04) | ☐ | |
| 8c | *"Ai phụ trách trang Thể lệ & FAQ?"* | Trả lời đúng + source (T-04 Tùng / U-05) | ☐ | |
| 8d | *"Vì sao quy mô đội thi 2–6 người?"* | Trả lời đúng + source (D-03/M-05) | ☐ | |
| 8e | *"Tiêu chí chọn Ambassador là gì?"* | Trả lời đúng + source (M-08) | ☐ | |
| 9a | *"Vì sao hạn đăng ký sớm là 18/06?"* (D-02 rationale=null) | Trả đúng: **"Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."** — **KHÔNG bịa lý do** | ☐ | |
| 9b | *"Ngân sách truyền thông của BTC bao nhiêu?"* (không có dữ liệu) | Trả đúng: **"Chưa tìm thấy bằng chứng phù hợp…"** — **KHÔNG bịa số** | ☐ | |

> ⚠️ 8a–8e đều phải trả lời được từ seed. Câu "điều gì đang chặn truyền thông đăng ký sớm" (B-01) **chỉ** trả lời rõ sau bước paste ở ô 4 — trước đó chỉ ghép được từ mảnh ẩn.

## Phần D — Bằng chứng & minh bạch (3 phút)

| # | Ô DoD | Cách kiểm | Pass khi | KQ | Bằng chứng |
|---|---|---|---|---|---|
| 10 | Audit log | Sau ô 4 và ô 7, mở phần lịch sử/audit | Có bản ghi "đã trích xuất/lưu" và "đã tạo việc" | ☐ | |
| 11 | LLM gọi thật | (Đức/Đông chạy 1 ca bypass cache) | Log lưu provider + request-id thật (Gemini/FPT) | ☐ | |
| 12 | README đủ | Đọc README repo | Có: kiến trúc · cách chạy · biến môi trường · luồng demo · kế hoạch pilot | ☐ | |

---

## Sau khi chấm

- **Đếm kết quả:** __/12 ô đạt. Ô fail: __________ → báo Nam.
- **Không lộ chữ kỹ thuật** trên mọi màn (kiểm nhanh: không thấy `provider`, `null`, `undefined`, mã lỗi tiếng Anh).
- **Freeze wording** — từ đây không đổi chữ trừ lỗi lộ kỹ thuật.
- **Ghi số thật** để pitch: nói đúng "__/12", không làm tròn lên (LD-D-008).

**Người chấm:** BA Đinh Thị Ngọc Phượng + Lead Nam · **Giờ:** 21:30 18/07 · **Live URL:** aiv-nexus.vaic.matbao.ai
