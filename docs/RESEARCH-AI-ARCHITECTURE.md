# RESEARCH — Kiến trúc phần AI của AIV Nexus

> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối) — đọc `docs/VAIC/MVP.md` + `docs/TASKS/00_OVERVIEW.md` TRƯỚC.**
> Còn hiệu lực nguyên vẹn: bounded call + Repair Feedback Contract §2/§2.1, budget cap, fail-closed, driver `scripted`, kỷ luật vận hành §8.
> Điều chỉnh theo CR-011: adapter giờ **4 driver — FPT (PRIMARY, DoD BTC bắt buộc gọi thật) / OpenRouter / Gemini / scripted**; cache mặc định BẬT để tiết kiệm credit FPT, `DEMO_LIVE=1` = bypass cache + khóa FPT + audit `provider/request_id`; **Node 2 CUT** (blocker nằm trong contract extraction); pipeline theo `00_OVERVIEW.md` (extract → confirm → rule engine R01–R06 → Pulse 3 risk cards → Memory Search P0). Biến môi trường chuẩn: xem `.env.example`.

- Trạng thái: **RESEARCH** — bản vẽ kiến trúc cho AI core, tài liệu chị em với `RESEARCH-AI-PROMPTS.md` (prompt là "ruột", file này là "khung").
- Căn cứ: CAP-003/005/012/013 (file 04 plan), PACK:07 context contract, LD-D-006 (stack + adapter + cache), LD-D-007 (fallback fail-closed), CR-008 (rule engine = code thuần, ngoài AI core).
- Nguyên tắc số 0: **KHÔNG có agent loop.** Pipeline biết trước 100% các bước; kiến trúc đã khóa là "deterministic workflow + 2 structured LLM nodes". Mọi thứ dưới đây là kỹ thuật quanh *một lượt gọi model có kiểm soát*, không phải vòng lặp tự quyết.

---

## 1. Bức tranh module

```text
app/ai/                          ← toàn bộ AI core, không import DB/ORM
  adapter/
    base.py        # interface duy nhất: complete(prompt_id, vars, schema) -> BaseModel
    openrouter.py  # driver PRIMARY
    gemini.py      # driver FALLBACK (native response_schema) + schema_sanitizer
    errors.py      # AIErrorClass + classify(exc) — bảng quyết định retry/failover
    budget.py      # cap cứng số call mỗi pipeline-run, đếm + log
    cache.py       # cached-fallback store (demo mode) — key 6 thành phần, fail-closed
  prompts/         # 4 file .md + registry.yaml + loader.py  (xem RESEARCH-AI-PROMPTS)
  schemas/         # pydantic: ObservedClaimList, DerivedAssessmentList, QueryPlan, ComposedAnswer
  nodes/
    node1_extract.py     # CAP-003 — 1 source vào, ObservedClaim[] ra
    node2_assess.py      # CAP-005 — cụm claims + blocker_definition vào, DerivedAssessment[] ra
    query_classify.py    # WS-13 (P1)
    answer_compose.py    # WS-13 (P1) + citation_validator (code, fail-closed)
```

**Ranh giới cứng nhất:** `app/ai/` là **hàm thuần** — nhận dữ liệu đã đóng gói, trả pydantic object, không đọc/ghi DB, không side effect. Persist (CAP-012), chọn claims cho Node 2, đóng gói evidence cho composer — tất cả là việc của orchestrator phía BE. Nhờ vậy: (a) eval harness gọi node bằng **đúng code path production** với fixture, không cần mock; (b) AI đổi model/prompt không chạm transaction.

## 2. Một lượt gọi model có kiểm soát ("bounded call" — thay thế agent loop)

Mọi node đều đi qua đúng một luồng, tối đa **3 lần chạm model** trong trường hợp xấu nhất:

```text
render(prompt_id, vars)                        # loader: system (tĩnh) + user (biến thiên)
→ driver.call(system, user, schema)            # timeout 60s/call
→ parse + pydantic validate
   ├─ OK → trả object (kèm meta: prompt_version, hash, model, params)
   ├─ SCHEMA_INVALID → retry ĐÚNG 1 lần, đính lỗi validator vào user message   [chạm 2]
   └─ lỗi khác → classify(exc):
        RETRYABLE (429/5xx/timeout)  → backoff jitter, thử lại 1 lần            [chạm 2]
        PROVIDER_DOWN                → failover driver còn lại (env var)        [chạm 2–3]
        FATAL (auth, 4xx khác)       → không thử — fail thẳng
→ mọi nhánh cạn → ProcessingFailure(scope=EXTRACTION|ASSESSMENT|QUERY, target_id)
→ demo mode duy nhất: tra cache fallback đúng key; miss/lệch version → lỗi, không lấy "gần đúng"
```

### 2.1 Hợp đồng phản hồi lỗi (Repair Feedback Contract)

Nguyên tắc: model **đề xuất**, harness **thực thi và phán xét**. Khi output hỏng, harness không "thử lại cho hên" — nó trả về một **bản kê vi phạm có địa chỉ** để lần gọi thứ hai là *sửa đúng chỗ*, giữ nguyên phần đúng:

```json
{
  "verdict": "REJECTED",
  "violations": [
    {
      "path": "claims[2].evidence.quoted_text",
      "rule": "EVIDENCE_VERBATIM",
      "got": "chưa nhận được logo",
      "expected": "substring đúng nguyên văn tại offset (120,184) của source",
      "hint": "Copy exact text from the source; do not paraphrase."
    },
    {
      "path": "claims[0].owner",
      "rule": "NULL_REQUIRES_UNKNOWN_FIELDS",
      "got": "owner=null nhưng 'owner' không có trong unknown_fields",
      "hint": "Add \"owner\" to unknown_fields."
    }
  ]
}
```

Ba tầng validator cùng đổ về một envelope này (nên chỉ cần **một** lượt repair cho mọi loại lỗi):

| Tầng | Bắt gì | Nguồn `path/rule` |
|---|---|---|
| L1 — Schema | JSON sai kiểu/thiếu field | map thẳng từ `pydantic e.errors()` (`loc` → path, `type` → rule) |
| L2 — Evidence | `quoted_text` ≠ substring tại offset; span ngoài biên; source_id lạ | evidence validator (code) |
| L3 — Business | enum sai; null không khai `unknown_fields`; `supporting_ids ⊄` evidence đã cấp; assessment thiếu `evidence_claim_ids` | rule validator (code) |

Message retry gửi model: *output cũ + envelope + chỉ dẫn "Fix ONLY the listed violations. Keep every other field byte-identical. Return the full corrected JSON."* — giữ phần đúng nguyên vẹn để không sinh lỗi mới.

**Retry là chính-sách-theo-loại-lỗi, không phải hằng số:**

| Loại lỗi | Retry? | Kiểu retry |
|---|---|---|
| **Parse fail** (JSON vỡ hẳn, không đọc nổi) | 1 lần | **Resample thuần** — không feedback, vì JSON vỡ thường do nhiễu sinh token, không có nội dung gì để "học"; đính feedback vào chỉ tốn token |
| L1/L2/L3 (JSON hợp lệ nhưng vi phạm luật — model sửa được) | 1 lần | **Repair có feedback** (envelope trên) |
| RETRYABLE (429/5xx/timeout) | 1 lần | Backoff + jitter — không feedback vì model không có gì để học |
| PROVIDER_DOWN | 0 | Failover sang driver còn lại |
| FATAL (auth/4xx khác) | 0 | Fail thẳng |

Phân biệt parse/semantic quan trọng vì hai lỗi này cần hai thuốc khác nhau: parse fail → thử lại rẻ; semantic fail → phải chỉ địa chỉ. Trường hợp xấu nhất một node vẫn ≤3 lần chạm (call → resample-parse → repair-semantic), nằm trong cap của `budget.py`. **Cấm tuyệt đối sửa im lặng output hỏng bằng heuristic** (tự đóng ngoặc, trả `{}` rỗng cho qua) — với hệ evidence-first, một object "vá cho chạy" lọt vào ObservedClaim tệ hơn một ProcessingFailure rõ ràng.

"Mặc định retry 3 lần" bị cấm trong codebase — mọi lần chạm model đều phải trả lời được "retry vì lý do gì, model sẽ biết thêm gì so với lần trước". Tổng chạm vẫn bị `budget.py` cap cứng. (Khớp PACK:07: "One retry is allowed with validator feedback"; hợp đồng này chỉ chuẩn hoá *hình dạng* của feedback đó.)

Roadmap: nếu WS-13 v2 sau này thêm tool-use read-only, cùng nguyên tắc áp cho tool result — tool do harness thực thi, lỗi trả về cùng envelope `{verdict, violations[]}` thay vì text tự do.

Ba bất biến của luồng:

1. **Budget tường minh** (`budget.py`): mỗi pipeline-run cap cứng tổng số model call (Node 1: ≤3, Node 2: ≤3, query: ≤6). Vượt cap = bug, raise ngay. Số call thật log vào EvaluationRun → hiện metric strip. Không có đường nào cho "gọi thêm một lần nữa xem sao".
2. **Phân loại lỗi tra bảng, không if-else rải rác** (`errors.py`): một enum `AIErrorClass{SCHEMA_INVALID, RETRYABLE, PROVIDER_DOWN, FATAL}` + một hàm `classify()` duy nhất. Quyết định retry/failover/fail nằm ở `base.py`, driver chỉ ném lỗi thô.
3. **Fail-closed mọi ngã**: không bao giờ trả partial, không bao giờ hạ chuẩn schema, không cache "gần giống". Hết đường = ProcessingFailure có scope (file 03 §4.5) để UI hiển thị đúng chỗ hỏng.

## 3. Adapter 3 driver (2 thật + 1 kịch bản)

| | `openrouter.py` (primary) | `gemini.py` (fallback) | `scripted.py` (test/offline) |
|---|---|---|---|
| Structured output | JSON schema mô tả trong prompt + pydantic validate ngoài | Native `response_schema` | Phát lại output soạn sẵn (từ ground truth), qua đúng validate path |
| Việc riêng phải làm | — | **`schema_sanitizer`**: JSON schema sinh từ pydantic phải gọt cho khớp dialect `response_schema` (bỏ `additionalProperties`, gọt `anyOf`/`format` không hỗ trợ…) — viết ngay ở P1, đây là chỗ vỡ sớm nhất khi test driver 2 | ~20 dòng: nhận list response, `pop(0)` mỗi call; hết list = lỗi (bắt test thiếu kịch bản) |
| Chuyển đổi | `AI_PRIMARY=openrouter` ↔ `AI_PRIMARY=gemini` — chỉ env var, không sửa call site | | `AI_PRIMARY=scripted` — chỉ trong test/skeleton, cấm ở production config |

**Driver `scripted` phục vụ 3 việc, đều là task sẵn có:** (1) extraction stub cho smoke E2E Slice 1 — orchestrator chạy đúng code path thật, chỉ model là giả; (2) test âm state machine/clarification không cần gọi model; (3) chạy eval structure không đốt quota (6 người chung rate limit). Nguyên tắc đi kèm: **eval mặc định không chạm model thật** — muốn live phải bật cờ tường minh, và cờ đó ghi vào eval export (khớp trường live/cached đã có).

Model ID cụ thể do AI engineer chốt sau khi test fixture đầu, ghi vào manifest (`runtime.llm.primary`) — kiến trúc không phụ thuộc.

## 4. Versioning & cache — sợi chỉ xuyên suốt

Mỗi kết quả AI mang bộ tem `{prompt_id, prompt_version, prompt_hash, model, params, schema_version}`:

- Ghi vào `ObservedClaim.prompt_version` / `DerivedAssessment.prompt_version` (field có sẵn theo domain model).
- Là 6 thành phần của **cache key fallback** (cùng `fixture_version` + `input_hash`). Sửa prompt → bump version → cache cũ tự vô hiệu. Cache CHỈ bật ở demo mode, có badge, fail-closed (LD-D-007) — **không phải** cache tăng tốc production.
- Prompt xếp tầng tĩnh-trước-biến-thiên (system/user split) — vừa là vệ sinh cache prefix nếu sau này gọi provider có prompt caching, vừa ép kỷ luật "dữ liệu không trộn vào chỉ dẫn".

## 5. Gắn với eval (quan trọng nhất về mặt vận hành)

- Harness (CAP-019) import **thẳng `nodes/*`** và chạy trên fixture — cùng code path, cùng adapter, cùng budget. Không có "chế độ test" riêng.
- DoD của mọi thay đổi trong `app/ai/`: chạy lại eval dev split. Đổi prompt, đổi model, đổi sanitizer — đều phải có số trước/sau.
- `answer_compose` có 2 lớp: LLM soạn + **citation_validator bằng code** (supporting_ids ⊆ evidence đã cấp, sai → hạ toàn bộ xuống INSUFFICIENT_EVIDENCE). Validator này là code production, đồng thời chính là assertion của EVAL-008/009 phía query.

## 6. Những thứ CỐ TÌNH không có trong kiến trúc

| Không có | Lý do một dòng |
|---|---|
| Agent loop / router / planner | Pipeline biết trước các bước; lock cấm; mọi hệ có loop đều phải trả thêm cả tầng guardrail (budget động, nén context, stop-guard) chỉ để kìm nó |
| Model tự gọi tool | AI node là hàm thuần; side effect là việc của orchestrator + human |
| LLM memory tự ghi | Phá governance human-confirm (đã phán quyết trong RESEARCH-AI-PROMPTS §6) |
| Nén context / sliding window | Context mỗi call là 1 source hoặc 1 cụm claim — nhỏ theo thiết kế |
| Tự sửa output hỏng bằng heuristic | Đã có validator-feedback retry 1 lần; quá nữa là fail-closed, không "đoán giúp model" |
| Retriever ngữ nghĩa / embedding | Non-goal 9; truy vấn là SQL trên typed state |

## 7. Thứ tự xây (khớp phase trong TASKS, không thay đổi TASKS)

1. `adapter/base.py` + `errors.py` + `budget.py` + driver OpenRouter + loader prompt → chạy được Node 1 stub.
2. `gemini.py` + `schema_sanitizer` → test 2 driver thật, chốt model ID.
3. Node 1 thật + eval tối thiểu → Node 2 → (P1) query pipeline.
4. `cache.py` fallback demo — làm cuối, khi đã có eval log để sinh cache từ live run pass.

## 8. Kỷ luật vận hành quanh AI core (đúc kết khảo sát — mỗi món ≤1h, đổ vào task sẵn có)

1. **Gate một lệnh** (`make gate` / `python -m eval.gate`): chạy trọn EVAL-001..011 → deterministic **fail 1 case = chặn, exit ≠ 0**; ghi `eval_report.json` (verdict mới nhất) + append `eval_runs.jsonl` (lịch sử, mỗi run 1 dòng đủ trường của eval export). Pre-gate h32 và Go/No-Go h36 của Lead chỉ cần đọc một dòng verdict. — Chủ: Duy Đông (đóng gói 3 dòng task P3 sẵn có, không phải việc mới).
2. **Demo checklist có lời thoại + dấu verified:** bảng 14 bước demo bổ sung 2 cột — **"Nói gì"** (nguyên văn lời dẫn cho demo operator) và **"Đã dry-run ✓"**; chốt bằng dòng "tất cả các bước đã dry-run". — Chủ: WS-12 (Lead + BA), làm ở Slice 4.
3. **Guard cho script phá huỷ:** `reset_demo.sh` từ chối chạy nếu thiếu `--yes`, và backup schema trước khi drop. Hai dòng, tránh tai nạn xoá nhầm giữa rehearsal. — Chủ: Đức.
4. **Validate skill tự động:** target `make skills-validate` gọi `tools/validate_skill_pack.py` (đã cài trong repo) — chạy sau mọi lần ai đó sửa `.claude/skills/`. Luật giữ skill gọn: skill nạp vào prompt, thân càng ngắn càng tốt. — Chủ: ai sửa skill thì chạy; Makefile do Lead thêm.

Điều **không** mượn từ khảo sát (ghi lại để khỏi bàn lại): LLM-as-judge cho eval — cùng bệnh "hai người chấm hai kết quả" mà BA đã bác ở BA-D-009; ground truth deterministic là chuẩn duy nhất. Đáng chú ý: ngay ở các hệ có dùng judge, judge cũng chỉ được report — không được quyền chặn gate.

## 9. Việc còn mở

1. Quy ước offset Unicode cho span (chung với BE — đã nêu ở RESEARCH-AI-PROMPTS §7).
2. Ngưỡng timeout tổng cho bước extract trong demo (script 0:20–0:55) → đo thật ở fixture đầu rồi chốt.
3. P1: quyết `query_classify` + `answer_compose` có dùng chung driver config với Node 1/2 hay cho phép model rẻ hơn (2 model khác nhau = 2 dòng manifest — kiến trúc cho phép sẵn).
