> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-11 — LLM Adapter + Cache + Cached Fallback

**Owner:** Duy Đông · **Phase:** P0 khung → P1 hoàn chỉnh · **Ref:** LD-D-006/007 · manifest runtime

## Mục tiêu
MỌI call LLM của product đi qua 1 interface duy nhất. Đổi model = đổi config, không sửa call site. Cache vừa tiết kiệm rate limit (tài khoản chung!) vừa là nguồn cached-fallback hợp lệ cho demo.

## Thiết kế
```
llm/adapter.py   — interface: complete_structured(prompt_id, input, schema) -> validated obj
llm/drivers/openrouter.py (PRIMARY) · llm/drivers/gemini.py (FALLBACK, native response_schema)
llm/cache.py     — key = sha256(fixture_version · prompt_version · model_id · params · schema_version · input_hash)
```
- Driver chọn bằng env `LLM_DRIVER=openrouter|gemini`; key trong `.env` (không commit).
- Validate pydantic theo schema; invalid → retry đúng 1 lần kèm lỗi; vẫn invalid → trả lỗi typed cho orchestrator (Node 1: extraction_run FAILED cho source đó; Node 2: candidate bỏ qua + log — **không bao giờ** nhét output sai schema vào DB).
- Timeout 60s/call, không retry vô hạn; log mọi call: prompt_id, model_id, latency, cache hit/miss.
- `model_id` = provider-qualified, chốt bởi Duy Đông đầu P2, ghi vào manifest + mọi eval export.

## Cache & fallback (LD-D-007 — 4 điều kiện)
- Hit chỉ khi **đủ 6 thành phần key khớp** — đổi prompt/model/schema/fixture là miss. **Fail-closed:** demo mode mà miss → lỗi rõ ràng + badge đỏ, KHÔNG lấy cache "gần đúng", không gọi live lén.
- `DEMO_MODE=cached` serve từ cache pack đã build từ live run pass (commit vào `fixtures/cache/`); UI hiện badge "resilience mode"; MC disclose bằng lời.
- Cached output không được tính là live eval pass, không làm số công bố (FEAT-09).

## Acceptance
- Test cả 2 driver trên cùng schema → cùng shape output; đổi env là chuyển.
- Test cache: hit đúng key, miss khi đổi 1 thành phần bất kỳ, fail-closed ở demo mode.
- Rate limit: chạy full eval 2 lần liên tiếp → lần 2 ~100% cache hit, 0 call mạng.

## DoD
Node 1/2 + eval đều gọi qua adapter (grep không còn call SDK trực tiếp); cache pack demo build xong trước rehearsal đầu (P4).
