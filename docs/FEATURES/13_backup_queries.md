# FEAT-13 — Decision & Volunteer Memory Search (P0 — REWRITE theo CR-011)

**Owner:** Duy Đông (retrieval-answer, prompt) + Lâm (retrieval query) + Tú (màn Memory) · **Mốc:** chạy đủ trước acceptance 21:30 tối 18/07 · **Ref:** MVP P0.3 · DoD BTC ("≥5 câu mẫu + 1 no-evidence refusal") · luồng 3/3

## Mục tiêu
Trả lời "why / who / what is blocking / process" **chỉ từ dữ liệu đã confirm**, luôn kèm source card. Đây là câu trả lời cho painpoint institutional memory (Problem relevance 20%) và "evidence-grounded search" trong rubric AI-native 20%.

## API
`POST /api/v1/search {question}` → `{answer, sources[{quote, source_id, type, timestamp}]}` hoặc `{no_evidence: true, message: "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."}`

## Luồng
1. **Retrieval (Lâm — deterministic):** keyword/structured match trên confirmed tasks/blockers/decisions + source quotes → candidates kèm nguồn. **Không vector DB** (out of scope MVP).
2. **Answer (Duy Đông — FPT):** prompt chỉ được dùng candidates; trả lời ngắn + trích quote. Candidates rỗng → **KHÔNG gọi LLM**, trả thẳng câu từ chối cố định.
3. UI (Tú): answer + source card (quote + link mở nguồn); state no-evidence rõ ràng.

## 6 câu acceptance (seed phải có evidence — bảng BA-P0.5)
1. "Why did we choose offline workshop?" → meeting note (networking, venue partner, hands-on)
2. "Who owns the poster issue?" → task/update assign Design Lead
3. "When was the blocker first raised?" → update có timestamp sớm nhất
4. "What is blocking registration?" → blocker + dependency chain
5. "Why was registration capped at 150?" → decision record + rationale
6. "What did we decide about X?" (không có data) → **câu từ chối, không bịa**

## Cấm (giữ định vị — BA-D-001 vẫn hiệu lực)
Một lượt hỏi–đáp; không hội thoại đa lượt, không nhớ ngữ cảnh; **không gọi là chatbot** trong demo/pitch ("không chỉ là chatbot hỏi đáp tài liệu"); không semantic search; không dùng kiến thức ngoài dữ liệu; draft records không được lộ trong kết quả.

## DoD
6/6 câu đúng expected trên live URL tại acceptance 21:30 (câu 6 = refusal); mỗi answer có ≥1 source card đúng quote; audit ghi search_answered + provider/request_id.
