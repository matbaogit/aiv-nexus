# ② Kiến trúc AI-Native & Đổi mới sáng tạo — 20đ

**Tuyên bố:** AI nằm ở đúng chỗ nó giỏi (đọc ngôn ngữ tự do → dữ liệu có cấu trúc; giải thích), còn quyết định rủi ro do **luật tất định** — không giao phán đoán quan trọng cho model. Đây là kiến trúc "AI-native có kỷ luật", không phải bọc GPT.

## Sơ đồ luồng

```
        NGƯỜI DÙNG dán update/meeting note (ngôn ngữ tự do)
                        │
              ┌─────────▼──────────┐
              │  AI EXTRACT (LLM)   │  ← chỗ AI: đọc free-text → typed JSON
              │  kèm source_quote   │     (task/blocker/decision/completed)
              └─────────┬──────────┘
                        │
              ┌─────────▼──────────┐
              │   EVIDENCE GATE     │  ← tất định: source_quote phải là
              │  (schema + verbatim)│     đoạn CÓ THẬT trong nguồn, else loại
              └─────────┬──────────┘
                        │ auto-commit (CR-015)
              ┌─────────▼──────────┐
              │  MEMORY (Postgres)  │  ← nguồn bất biến + record có kiểu
              │  pgvector linking   │     (vector CHỈ để nối blocker↔task,
              └─────────┬──────────┘     dedupe entity — KHÔNG tạo fact)
                        │
        ┌───────────────┼────────────────┐
        ▼                                ▼
┌───────────────┐              ┌──────────────────┐
│ RULE ENGINE   │              │  MEMORY SEARCH   │
│ R01–R07 TẤT   │              │ retrieval (keyword│
│ ĐỊNH → Pulse  │              │ + pgvector) →     │
│ AI chỉ GIẢI   │              │ compose gate:     │
│ THÍCH thẻ     │              │ không nguồn→TỪ CHỐI│
└───────────────┘              └──────────────────┘
```

## Bằng chứng (verify live 18/07)

Một thẻ Pulse thật trả về từ `/api/v1/pulse` (thẻ HIGH mọc sau khi dán update mở màn trong demo):
```json
{ "level": "high", "rules": ["R02","R06"], "item_kind": "blocker",
  "title": "Trang Thể lệ & FAQ chưa live",
  "affected_work": "Chạy chuỗi countdown đăng ký sớm; Gửi email nhắc hạn đăng ký sớm; Gửi media kit cho đối tác truyền thông các trường",
  "source_quote": "...trang thể lệ trên website chưa live nên cả hai chưa đi được...",
  "suggested_action": "Ưu tiên đưa trang Thể lệ & FAQ bản final lên trước 17:00 hôm nay...",
  "ai_explanation": "Một điều kiện đang chặn 3 việc truyền thông ở 3 đầu mối, hạn đăng ký sớm 18/06..." }
```
→ `rules` (tất định: R02 chặn ≥2 việc + R06 hạn hôm nay) **tách khỏi** `ai_explanation` (AI). Judge thấy rõ chỗ nào máy tính, chỗ nào AI nói.

## Điểm đổi mới
1. **Evidence-gated auto-commit** (CR-015): typed output qua schema + có source_quote thật thì tự lưu; người **hậu kiểm** (sửa/xóa có audit) thay vì gác cổng từng dòng — nhanh mà vẫn an toàn.
2. **Adapter đa provider**: đổi nhà cung cấp LLM bằng 1 biến env; response ghi `provider` (bằng chứng gọi thật, đổi được).
3. **Vector chỉ để LIÊN KẾT, không để tạo sự thật**: pgvector nối blocker↔task cùng tham chiếu + gộp thực thể Person/Team AI tự tạo — không bịa fact. Tránh bẫy "RAG bịa".
4. **Retrieval hybrid** (CR-022): Memory Search kết hợp keyword + vector (RRF fusion), có kill-switch; nhưng **compose gate fail-closed giữ nguyên** — giàu bằng chứng hơn không khiến model bịa.
5. **Rule engine tất định**: cùng dữ liệu → cùng kết quả, có test — cảnh báo giải thích được bằng luật, không phải "AI cảm thấy".

## Câu nói khi pitch
> "AI đọc tin nhắn lộn xộn thành dữ liệu có cấu trúc — việc nó giỏi. Còn 'việc này rủi ro cao hay thấp' là **luật**, ai kiểm cũng ra một kết quả. Chúng tôi không để model tự phán cái quan trọng."

## Diagram
- **README §2–3 đã có diagram mermaid** (nguồn → extract → evidence gate → memory → rule engine/pulse → search, chỗ nào LLM chỗ nào tất định) — GitHub render trực tiếp, judge nhìn thấy trong 30 giây.
- Bản hình cho slide pitch: làm trước Demo Day (không chặn nộp 11:00).
