# ⑤ An toàn AI, Grounding & Độ tin cậy — 15đ

**Tuyên bố:** Đây là tiêu chí mạnh nhất — và chứng minh được **sống** ngay trên live, không phải slide. Nguyên tắc: không có bằng chứng thì không nói; người luôn kiểm soát được.

## Bằng chứng (verify trực tiếp live 18–19/07 — có thể lặp lại trước giám khảo)

**1. Không bịa — từ chối khi không có dữ liệu**
Hỏi *"Ngân sách truyền thông của BTC bao nhiêu?"* (cố ý không seed con số ngân sách vận hành nội bộ):
```json
{ "answer": "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có.",
  "sources": [], "no_evidence": true }
```

**2. Có căn cứ — trả lời kèm nguồn**
Hỏi *"Ai phụ trách trang Thể lệ & FAQ?"* (câu gợi ý có sẵn trên màn hình — verify live 19/07):
```json
{ "answer": "Tùng phụ trách trang Thể lệ & FAQ [1]",
  "sources": [1 nguồn meeting_note], "provider": "gemini", "no_evidence": false }
```
→ nguồn dẫn về mở được trong Kho dữ liệu, gọi LLM thật (`provider`, `request_id`).
> ⚠️ Khi demo sống: dùng **đúng các câu gợi ý có sẵn trên màn hình Tra cứu** (đã verify) — hệ thống thiên về TỪ CHỐI khi câu hỏi lệch khỏi bằng chứng (fail-closed by design), ứng khẩu câu lạ có thể bị từ chối dù kho có dữ liệu gần đúng.

**3. Mọi fact đều truy về nguồn** — mỗi record/thẻ có `source_quote` là đoạn chữ **có thật** trong nguồn (gate verbatim: trích sai → loại).

## Các lớp an toàn (đã có trong code)
| Lớp | Cơ chế |
|---|---|
| Evidence gate | `source_quote` bắt buộc + phải là substring nguyên văn của nguồn |
| No-evidence refusal | compose gate trả `INSUFFICIENT_EVIDENCE` khi không đủ căn cứ |
| Nguồn bất biến | `source_documents` không sửa/xóa được |
| Hậu kiểm có vết | sửa/xóa record đi qua audit append-only |
| AI không tự hành động | không tự nhắn, không đổi ưu tiên, không giao việc |
| Chống injection | escape XML trong evidence block; secret qua env |
| Fail-soft | thiếu dữ liệu phụ → suy giảm nhẹ, không sập |

## Trả lời câu Q&A chắc chắn bị hỏi: "AI sai thì sao?"
> "Ba tầng chặn: (1) AI chỉ trích được cái **có thật** trong nguồn, trích sai bị loại; (2) không đủ bằng chứng thì **từ chối** chứ không đoán; (3) người **hậu kiểm** sửa/xóa được, mọi thay đổi có audit. Demo được ngay: đây, tôi hỏi câu không có dữ liệu — nó từ chối."

## Câu nói khi pitch (cảnh đắt nhất)
> "Đội nào cũng khoe AI trả lời hay. Chúng tôi khoe AI biết **nói KHÔNG** — hỏi cái nó không có bằng chứng, nó từ chối thẳng. Đó là thứ một tổ chức dám tin."

## ⚠️ Còn thiếu
- Script demo sống "sửa/gỡ record hậu kiểm + audit hiện vết" (Nam + Phượng).
- ½ trang guardrail/threat-model (Đông) — toàn thứ đã có, chỉ kể ra.
