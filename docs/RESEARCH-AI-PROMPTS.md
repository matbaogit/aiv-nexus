# RESEARCH — Thiết kế prompt runtime cho AI của AIV Nexus

> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối) — đọc `docs/VAIC/MVP.md` + `docs/TASKS/00_OVERVIEW.md` TRƯỚC.**
> Còn hiệu lực: nguyên tắc chung §3 (grounding, quote-then-answer, few-shot có ca âm, JSON+pydantic retry, registry version hoá, tầng tĩnh/động) và phán quyết memory §6.
> ĐÃ LỖI THỜI: cấu trúc 4 prompt cũ, ObservedClaim 7 type, Node 2 riêng (CUT), clarification 2-approve (CUT), blocker-phải-có-deadline.
> Chuẩn mới cho extraction = `02_extraction_contract.json` của BA (source_quote, blocker 5 type + risk_or_concern/insufficient_evidence, missing_information[]); Memory Search giờ là P0 với câu từ chối cố định. Cập nhật chi tiết sau khi Nam duyệt 4 artefact BA.

- Trạng thái: **RESEARCH** — tài liệu tham khảo cho người làm WS-04/WS-06/WS-13; không phải task, không thay đổi scope.
- Phạm vi: prompt mà **backend AIV Nexus gửi cho model lúc chạy** (qua LLM adapter, LD-D-006) — không liên quan prompt công cụ dev.
- Căn cứ scope: BA-D-001 (query box 1 lượt, không phải chatbot), BA-D-005 (định nghĩa blocker), CR-004 (domain model), CR-008 (rule engine — không dùng AI), PACK:07 (context contract), non-goal 7/9/14.

---

## 1. Khung scope

| | CP2 (đã ký) | Roadmap (sau hackathon) |
|---|---|---|
| Q&A | 1 ô nhập → 1 trả lời kèm citation, một lượt | Hội thoại nhiều lượt |
| Memory | Không có | Entity-pinning bằng code (không phải LLM memory) |
| Retrieval | Truy vấn deterministic vào Postgres | Có thể thêm tool-use loop read-only |
| Playbook/skill runtime | Không — prompt registry version hoá là dạng "skill tĩnh có governance" duy nhất | Lớp playbook có kiểm soát: người viết, version như prompt, cấm model tự sửa (dynamic skill discovery + self-modifying memory vẫn cấm) |
| Tên gọi | Không gọi là chatbot, không gọi là agent | — |

## 2. Kiến trúc Q&A: grounded QA trên typed state, KHÔNG phải vector RAG

Dữ liệu đã có cấu trúc và đã human-confirm → bài toán là *dịch câu hỏi thành truy vấn* rồi *diễn đạt kết quả có bằng chứng*, không phải tìm đoạn văn tương tự (semantic search = non-goal 9).

```text
Câu hỏi
→ [LLM: query_classifier]  {intent, entity_key|null, field, time_scope}
→ [Code] truy vấn deterministic (CurrentOperationalItem / DecisionVersion / ReviewEvent / SourceSpan)
→ [Code] đóng gói evidence blocks có ID + nhãn (FACT/INFERENCE, status)
→ [LLM: answer_composer]   câu trả lời, mỗi câu kèm supporting_ids
→ [Code] validate: mọi supporting_ids ⊆ evidence đã cấp; sai → INSUFFICIENT_EVIDENCE (fail-closed)
```

- LLM chỉ đứng 2 chỗ (hiểu câu hỏi, diễn đạt); retrieval + citation validation là code.
- Không tìm thấy dữ liệu → code trả `INSUFFICIENT_EVIDENCE` luôn, không cần gọi LLM lần 2 → EVAL-008 test máy móc được.
- 4 intent: `CURRENT_STATE / DECISION_HISTORY / BLOCKER_DEPENDENCY / SOURCE_LOOKUP` (+ `UNSUPPORTED`).
- Nhãn `CONFIRMED_FACT / INFERENCE / CONFLICTING` là **metadata sẵn có trong DB**, code gắn khi đóng gói — không phải LLM tự phán.

## 3. Nguyên tắc chung cho mọi prompt

1. **Chỉ dẫn tiếng Anh, dữ liệu + few-shot tiếng Việt** (fixture tiếng Việt thuần theo BA-D-008). Duy Đông A/B bản full tiếng Việt trên fixture đầu, cái nào coverage cao hơn thì chốt và ghi vào changelog.
2. **Evidence đóng gói bằng XML tags có ID**:
   ```xml
   <evidence id="CLM-021" status="CONFIRMED" kind="FACT" source="FIX-v1:SRC-03:span(120,184)">...</evidence>
   ```
3. **Luật grounding 3 câu** trong mọi system prompt: chỉ dùng thông tin trong context đã cấp · mỗi khẳng định kèm ID evidence · thiếu evidence → trả đúng chuỗi quy ước, không xin lỗi, không đoán.
4. **Quote-then-answer**: trích nguyên văn evidence quyết định trước, trả lời sau — giảm bịa, validate rẻ (đối chiếu `quoted_text` của SourceSpan).
5. **Structured output**: mọi prompt kết thúc bằng "Return ONLY valid JSON matching the schema" + schema; adapter validate pydantic, retry đúng 1 lần kèm lỗi validator, lần 2 fail → `ProcessingFailure` scoped (PACK:07).
6. **Few-shot dạy hành vi biên**: luôn có ví dụ âm (unanswerable → `INSUFFICIENT_EVIDENCE`; non-blocker → không trích) — ví dụ âm quan trọng hơn ví dụ dương.
7. **Không hardcode nghiệp vụ trong prompt**: định nghĩa blocker, ngưỡng ngày… tiêm từ fixture manifest/config vào biến template. Sửa nghiệp vụ = sửa manifest, không bump prompt version.
8. **Thứ tự nội dung**: phần tĩnh (identity, rules, few-shot) đứng trước, phần biến thiên (evidence, câu hỏi) đứng sau — vệ sinh prefix-caching, và tách được system/user message.
9. **Kỹ thuật portable theo provider**: tất cả kỹ thuật trên là prompt-level, chạy được trên mọi model qua adapter (OpenRouter primary → Gemini fallback). Không thiết kế phụ thuộc tính năng riêng của một API cụ thể; các tối ưu API-level (native citations, enforced JSON, prompt cache header) ghi nhận là nâng cấp roadmap khi gọi thẳng một provider.

## 4. Format file prompt

Mỗi prompt là 1 file Markdown trong `prompts/`, gồm **YAML frontmatter (metadata) + body theo section chuẩn + user template**:

```markdown
---
id: claim_extractor
node: NODE_1
version: 1.0.0
schema: app/schemas/observed_claim.py::ObservedClaimList
input_vars: [source_id, source_type, source_timestamp, reporting_period_end, source_text]
changelog:
  - "1.0.0: bản đầu"
---

# IDENTITY
(vai + tính cách làm việc, 2–3 câu)

# RULES
(đánh số, mỗi luật 1 dòng)

# INPUT FORMAT
(ví dụ nhúng cho model thấy đúng hình dạng input sẽ nhận)

# EXAMPLES
(few-shot tiếng Việt, có ví dụ âm)

# OUTPUT
Return ONLY valid JSON matching the schema below. No prose.
{{output_schema}}          ← sinh tự động từ pydantic model_json_schema()

# USER TEMPLATE
(phần render mỗi request, chứa {{biến}})
```

**Cơ chế đi kèm:**

- **Loader** (~50 dòng): `python-frontmatter` + Jinja2. Trên `# USER TEMPLATE` → system message (tĩnh); dưới → user message (render mỗi request).
- **`registry.yaml` sinh tự động** bằng script quét `prompts/` (id, path, version, sha256) — không viết tay để tránh hai nguồn sự thật. `prompt_version + hash` log vào mọi ObservedClaim/DerivedAssessment (field có sẵn theo file 03) và nằm trong cache key của cached fallback (LD-D-006).
- **Schema link tới code**: frontmatter trỏ pydantic model; block `# OUTPUT` sinh từ `model_json_schema()` lúc render — sửa schema một chỗ, prompt tự khớp, không drift.
- **Kỷ luật đổi prompt**: sửa nội dung = bump `version` + dòng changelog + **chạy lại eval dev split (WS-10) trước khi merge**. Version đổi → cache fallback cũ tự vô hiệu (đúng ý đồ).

## 5. Danh sách prompt (4 file)

```text
prompts/
  claim_extractor.md            # NODE_1 — P0
  blocker_conflict_assessor.md  # NODE_2 — P0 (gộp cả clarification draft)
  query_classifier.md           # WS-13 — P1
  answer_composer.md            # WS-13 — P1
  registry.yaml                 # sinh tự động
```

### 5.1 `claim_extractor.md` (P0)

- **IDENTITY:** "You extract operational facts from Vietnamese workplace text for an NPO. You are a careful clerk, not an analyst: you record only what the text SAYS."
- **RULES (6):**
  1. Mỗi fact 1 claim; `claim_type ∈ {PROGRESS, OWNER, DEADLINE, STATUS, DECISION, BLOCKER_SIGNAL, DEPENDENCY}`.
  2. `evidence`: chép **đúng nguyên văn** substring (offset + verbatim text). Không paraphrase trong evidence.
  3. Field thiếu → `null` **và** liệt kê vào `unknown_fields`. Tuyệt đối không đoán owner/deadline/status.
  4. Ngày tương đối ("thứ 6 tuần sau") → chỉ resolve bằng `reporting_period_end` được cấp; không resolve được → giữ nguyên văn trong value + thêm "deadline" vào `unknown_fields`.
  5. Không trộn thông tin ngoài `<source>` này. Mỗi call 1 source.
  6. Câu nói về hệ quả/tác động **không phải fact** — không trích thành PROGRESS/STATUS (đó là việc của assessment).
  7. **`DECISION` = ghi nhận "ai đã quyết cái gì, ghi ở đâu"** (BA-D-011): value phải chứa người quyết + nội dung quyết định; không đánh giá đúng/sai, không tự xác lập. Nguồn không nói ai quyết → `decided_by` vào `unknown_fields`.
- **EXAMPLES:** 4 ca — đủ field / thiếu owner / ngày tương đối / **DECISION có người quyết** ("chị X chốt làm offline trong họp 3/7").
- **OUTPUT:** `ObservedClaim[]` (file 03 §3.3).
- ⚠️ **Chốt sớm quy ước offset trên tiếng Việt có dấu**: đếm theo Unicode codepoint (Python `str` index), ghi vào contract — kẻo FE highlight lệch span.

### 5.2 `blocker_conflict_assessor.md` (P0)

- **IDENTITY:** "You assess whether claims imply a BLOCKER or CONFLICT candidate. You produce HYPOTHESES for a human to review — never conclusions."
- **Input:** `<claims>` (do code chọn, không phải cả DB) + `<blocker_definition>` (nguyên văn định nghĩa BA-D-005 tiêm từ fixture manifest).
- **RULES (8 — cập nhật theo định nghĩa BA đã chốt tại BA-D-005):**
  1. BLOCKER candidate chỉ khi khớp định nghĩa được cấp VÀ có ≥1 claim id trong `evidence_claim_ids`.
  2. Việc bị chặn **phải có deadline**. Việc thiếu deadline mà kẹt → KHÔNG phải blocker; đánh dấu hướng "cần làm rõ" (missing deadline), không im lặng bỏ qua.
  3. **Chặn một phần = chặn** — nhị phân, không có mức độ.
  4. **Ai nắm điều kiện chặn cũng được — kể cả chính người phụ trách** ("em chưa làm vì bận X" + việc có deadline → vẫn NÊU thành candidate). Lưới rộng có chủ đích; người duyệt sẽ lọc.
  5. Than phiền/lo lắng chung, rủi ro chưa chặn việc nào, điều kiện không chỉ được vào câu chữ trong nguồn → KHÔNG trả gì.
  6. CONFLICT candidate chỉ cho mâu thuẫn **ngầm**; mâu thuẫn tường minh cùng field do matcher deterministic bắt.
  7. `uncertainty ∈ {LOW, MEDIUM, HIGH}` — trung thực; HIGH là câu trả lời tốt. Không gán severity/priority, không đề xuất escalation.
  8. Nếu 1 câu hỏi giải quyết được → điền `proposed_question` (1 câu, tiếng Việt, giọng đồng nghiệp, nêu ngữ cảnh ngắn, hỏi đúng 1 fact, gửi owner đã confirmed nếu có — wording cuối do BA duyệt, BA-D-012). **Ưu tiên hỏi dạng xác-nhận thay vì câu mở khi evidence gợi ý một giá trị khả dĩ**: "Deadline banner vẫn là 20/7 hay đã đổi?" thay vì "deadline là bao nhiêu?" — phỏng đoán chỉ nằm trong câu hỏi (không vào state, vẫn qua 2 approve theo CR-006), nhưng câu cụ thể giúp owner trả lời nhanh và ít mơ hồ (tránh đúng ca "25/8 hay 26/8 gì đó" mà BA đã cảnh báo ở BA-D-007). Không có căn cứ thì mới hỏi mở.
- **EXAMPLES (4 — hai ví dụ dương phải phủ cả hai kiểu blocker):** blocker ngầm do bên khác (F-03) · **tự-chặn có deadline (F-18 "em bận thi") → candidate** · non-blocker than phiền (F-04) · việc kẹt nhưng không deadline → hướng cần-làm-rõ.
- **OUTPUT:** `DerivedAssessment[]`.
- Ghi chú: clarification **gộp vào đây** (field `proposed_question`) — đỡ 1 lần gọi model; rule engine CR-008 là code thuần, không có prompt.

### 5.3 `query_classifier.md` (P1 — WS-13)

- **IDENTITY:** "Translate one Vietnamese question into a structured query. You do NOT answer it."
- **Input:** câu hỏi + `<known_entities>` (danh sách entity_key đã confirm, do code cấp).
- **RULES (3):**
  1. `intent ∈ {CURRENT_STATE, DECISION_HISTORY, BLOCKER_DEPENDENCY, SOURCE_LOOKUP, UNSUPPORTED}`.
  2. `entity_key` phải match danh sách `known_entities`; không match → `null` (code sẽ trả INSUFFICIENT_EVIDENCE — model không được đoán/bịa entity).
  3. Câu hỏi ngoài phạm vi vận hành → `UNSUPPORTED`.
- **OUTPUT:** `{intent, entity_key|null, field|null, time_scope|null}`.

### 5.4 `answer_composer.md` (P1 — WS-13)

- **IDENTITY:** "Compose an answer in Vietnamese using ONLY the evidence blocks below."
- **RULES (5):**
  1. Mỗi câu phải có `supporting_ids ⊆` evidence ids đã cấp.
  2. Quote-then-answer: trích nguyên văn evidence quyết định trước, trả lời sau.
  3. Evidence `kind=INFERENCE` phải diễn đạt "hệ thống đánh giá…" — không bao giờ như fact.
  4. Evidence mâu thuẫn → `answer_status: CONFLICTING_EVIDENCE`, trình cả hai, không chọn phe.
  5. Không đủ evidence → `answer_status: INSUFFICIENT_EVIDENCE`, `statements: []`, không xin lỗi, không độn chữ.
- **OUTPUT:** `{answer_status ∈ {ANSWERED, PARTIAL, INSUFFICIENT_EVIDENCE, CONFLICTING_EVIDENCE}, statements[{text, supporting_ids, kind}], missing_information}`.
- **Lưu ý wording:** enum là mã nội bộ — UI hiển thị bản dịch BA chốt (INSUFFICIENT_EVIDENCE → "chưa đủ căn cứ"); cấm lộ enum/mã kỹ thuật lên màn hình (BA-D-012).
- **Hậu kiểm code (bắt buộc):** `supporting_ids` lệch khỏi evidence đã cấp → hạ toàn bộ xuống `INSUFFICIENT_EVIDENCE` (fail-closed, cùng triết lý publication gate của Pulse).

## 6. Memory — phán quyết

| Loại | Phán quyết |
|---|---|
| Organizational truth | Đã có Postgres + event store. LLM không bao giờ ghi vào từ hội thoại (đã khóa trong spec) |
| Thread memory (hiểu "nó", "task đó") | CP2: không tồn tại (1 lượt). Roadmap: **entity-pinning bằng code** — lưu `{last_entities}` trong session app, cấp cho query_classifier lượt sau. Deterministic, ~5 dòng, không phải LLM memory |
| Cross-session LLM memory (model tự ghi nhớ) | **Không dùng ở mọi tầng** — mở kênh ghi ngoài event store là phá governance "truth phải qua human confirm" |

## 7. Việc còn mở (không phải blocker)

1. A/B ngôn ngữ chỉ dẫn (EN vs VI) trên fixture đầu — Duy Đông, ghi kết quả vào changelog prompt.
2. Chốt quy ước offset Unicode (mục 5.1) vào file 03/contract — cùng BE.
3. Roadmap: tool-use loop read-only (`state.read`, `decision.history`, `source.get_span`) cho câu hỏi đa bước; native citation/enforced-JSON khi gọi thẳng một provider.
