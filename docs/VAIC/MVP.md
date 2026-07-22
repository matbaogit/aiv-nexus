# Chốt MVP P0 — AIV Nexus

Trong 48 giờ, chỉ làm **một luồng end-to-end** giải trực tiếp ba painpoint BTC nêu: update thủ công, blocker phát hiện muộn và context/decision bị thất lạc. 
```text
Nhập update tự do (note/tin nhắn volunteer, meeting note)
→ AI trích xuất dữ liệu có cấu trúc
→ Auto-commit vào institutional memory (CR-015 — bỏ human confirm; qua validate + source_quote là lưu)
→ Vector search link blocker ↔ task cùng reference, dedupe (CR-015)
→ AI tự tạo Person/Team được mention trong record trích xuất (CR-015)
→ Blocker Radar gắn cờ rủi ro
→ Memory Search trả lời kèm bằng chứng
→ Người hậu kiểm: sửa/xóa record sai (audit log đầy đủ)
```

## P0 cần hoàn thành

| P0 | Tính năng | Painpoint giải quyết | Definition of Done |
|---|---|---|---|
| **P0.1** | AI Update Inbox | Update thủ công | Paste text → AI trích xuất task/blocker/decision → **auto-commit vào DB (CR-015, bỏ bước Confirm)** → hiển thị kết quả đã lưu, người hậu kiểm sửa/xóa được |
| **P0.2** | Blocker Radar | Blocker muộn | Có rule phát hiện dependency, stale task, deadline risk; **blocker link tới task cùng reference bằng vector search (CR-015)**; mỗi alert có evidence và next action |
| **P0.3** | Memory Search | Context loss | Hỏi “why/who/what is blocking” → trả lời có source; không source → từ chối suy đoán. *(CR-022: retrieval **hybrid keyword + pgvector**, evidence kèm record_title + owner/author; compose gate fail-closed giữ nguyên)* |
| **P0.4** | Seed data & demo story | Chứng minh toàn bộ flow | Một câu chuyện xuyên suốt về AIV community workshop với cross-team dependency |

## Không làm P0

- Không tích hợp Slack, Notion, Gmail, Drive thật.
- Không tự gửi notification.
- Không upload PDF/file nếu paste text đã chạy.
- Không đăng nhập/SSO/RBAC đầy đủ.
- Không knowledge graph, không multi-agent. *(CR-015 gỡ "không vector DB": pgvector trên Postgres sẵn có cho link blocker↔task + dedupe Person/Team; **CR-022 mở rộng thêm cho retrieval Memory Search — hybrid vector+keyword, có kill-switch `SEARCH_VECTOR=off`** — luật evidence/refusal không đổi.)*
- Không dashboard analytics/chart.
- Không chấm hiệu suất hay ranking volunteer.
- Không chat chung chung “hỏi gì cũng biết”.

***

# Bổ sung theo brief CP1 (Lead rà 18/07 chiều — nguyên văn brief: [brief_cp1.md](brief_cp1.md))

Brief là **cam kết đã nộp BTC**. Đối chiếu hệ thống thật → các mục dưới đây vào thẳng scope.
Backend đã phủ gần hết lời hứa; gap còn lại chủ yếu ở lớp hiển thị.

## P0 bổ sung — PHẢI có trước CP2 23:00

| # | Việc | Lời hứa brief tương ứng | Owner | Ghi chú |
|---|---|---|---|---|
| **P0.5** | Inbox **SỬA** được record (dùng `patchRecord` có sẵn trong `lib/api/http.ts`) — hiện mới có Gỡ/xóa | "Người dùng review thông tin AI trích xuất" | Tú | Đây là cảnh demo thay cho lời hứa "review trước khi lưu" — bắt buộc có sửa HOẶC tối thiểu xóa + nói đúng giọng brief_cp1.md |
| **P0.6** | Render `ai_explanation` trên risk card (backend ĐÃ điền top-3, RiskRow chưa hiện) | "AI giải thích tác động và đề xuất hành động" | Tú | ~10 dòng — biến lời hứa thành thứ nhìn thấy được |
| **P0.7** | Bộ câu gợi ý Memory (`lib/wording.ts` SEARCH_SUGGESTIONS) chứa 2 câu brief: *"Điều gì đang chặn workshop tháng 8?"*, *"Tại sao team quyết định tổ chức offline?"* — seed trả lời được cả 2 kèm nguồn | Câu hỏi mẫu trong brief | Phượng (wording) + Tú (paste) | Judge sẽ thử đúng câu trong brief |
| **P0.8** | Demo arc có cảnh **2 update từ 2 team → hệ thống gộp thành MỘT blocker card** | "Blocker lặp lại ở nhiều team" | Phượng + Nam (script) | Đã chạy thật trên live — chỉ cần đưa vào kịch bản demo/video |
| **P0.9** | Seam FE = `httpApi` (badge MOCK không được xuất hiện trên live) — working tree đang có bản lật về mock chưa commit | Toàn bộ brief | Tú | Ô acceptance mới: "không có badge MOCK" |

## P1 — làm nếu còn giờ trước freeze 20:00, cắt được không phạm brief

| # | Việc | Ghi chú |
|---|---|---|
| P1.1 | Blocker card list từng việc bị chặn (tách `affected_work` theo `"; "`) | Tăng thuyết phục cho cảnh dedupe |
| P1.2 | Hiển thị Person/Team auto-created (badge/panel nhỏ) | Không kịp thì NÓI MIỆNG khi demo, không claim trên slide |
| P1.3 | FE gửi `author` vào POST /search (attribution log — API đã nhận optional) | Nice-to-have observability |

**Không claim khi pitch** (chưa có thật): notification, tích hợp Slack/Notion, forget-password, ranking volunteer → nói "roadmap".

## Tiêu chí chấm điểm — BỘ THẬT (nguồn duy nhất: [RUBRIC.md](RUBRIC.md) · plan hành động: [PLAN-CHAM-DIEM.md](PLAN-CHAM-DIEM.md))

> ⚠️ Bảng rubric cũ (Problem relevance/Deployment/**Startup potential**…) từng nằm ở đây và trong
> guideline là bản ĐOÁN trước khi có ảnh rubric BTC — **LỖI THỜI, đừng làm theo**. Đặc biệt:
> KHÔNG có tiêu chí "Startup potential" — đừng soạn slide riêng cho nó; và 40/100 điểm nằm ở
> UX + An toàn + Trình bày mà bộ cũ không hề nhắc.

| # | Tiêu chí THẬT | Điểm | Trạng thái | Việc PHẢI xử lý |
|---|---|---:|---|---|
| 1 | Chất lượng triển khai kỹ thuật | 20 | ✅ mạnh (live HTTPS, test PG, seed/reset, security review) | **README hoàn chỉnh tối nay** (Nam) · UAT 12 case ghi pass/fail thật (Phượng) |
| 2 | Kiến trúc AI-Native & Đổi mới | 20 | ✅ mạnh (adapter đa provider, evidence-gated auto-commit, pgvector linking, rule tất định + AI explain) | 1 trang "AI-Native Architecture" trong README/description — giám khảo phải NHÌN THẤY trong 30s (Nam+Đức) |
| 3 | Kinh doanh & Lộ trình Pilot | 20 | 🔴 **YẾU NHẤT — 20đ đang trống** | Baseline Đức (hạn 18:00, trễ thì ước-lượng-ghi-rõ) → slide ROI "X phút tay → Y giây Nexus" + pilot 3 tháng có KPI + chi phí ~$X/tháng (Phượng+Nam). Ý "mở rộng nonprofit" cũ chỉ là 1 dòng trong slide này |
| 4 | UX AI-Native & Thiết kế | 15 | 🟡 (3 màn đúng painpoint, auto-commit UX, refusal tử tế) | Tú: seam + wording Phượng chốt trước freeze; câu chuyện "không phải học AI — dán tin nhắn như vẫn dán" |
| 5 | An toàn AI, Grounding, Tin cậy | 15 | ✅ **MẠNH NHẤT — phải phô ra** (quote gate 2 lớp, refusal, audit immutable, hậu kiểm có vết, fail-soft) | Script "AI sai thì sao?" + cảnh Q6 từ chối trong video + ½ trang guardrail/threat-model (Đông) |
| 6 | Trình bày & Bảo vệ | 10 | 🟡 | Video ≤5' theo demo story (Tú) · pitch 4' đúng nhịp + đề cương Q&A 2' (Nam+Phượng) · description tự-đứng-được cho vòng AI sơ loại |

**Thứ tự ưu tiên giờ còn lại:** P0.9 → P0.5/P0.6 (Tú) ∥ README + trang AI-Native (Nam+Đức) ∥ baseline (Đức, hạn 18:00) → P0.7/P0.8 vào demo script → acceptance → **slide #3 Kinh doanh/Pilot + guardrail #5 + đề cương pitch #6** (Nam+Phượng+Đông — KHÔNG còn slide "Startup potential").

**Wireframe chuẩn 4 màn + demo script 5' có kết quả kỳ vọng từng bước:** [MVP-draft.md](MVP-draft.md) §4 + §6 (bản clean-room từ đề bài + brief, đã qua 1 vòng codex 18/07 chiều — Tú đối chiếu UI, quay video theo đúng script §6; trước MỖI lần diễn: `make reset`). Bổ sung theo codex: mọi màn đủ loading/lỗi/rỗng, **Gỡ phải có xác nhận** (làm cùng P0.5).

***

# Demo story chuẩn

## Bối cảnh

**AIV GenAI Community Workshop** có các workstream:

- Program: agenda, nội dung, speaker
- Community: đăng ký người tham gia, tuyển volunteer
- Design: poster, social asset
- Operations: phân ca volunteer, check-in, logistics

## Dependency chính

```text
Poster final từ Design
→ Community mở registration form
→ Operations chốt volunteer roster
→ Training check-in volunteer
→ Workshop readiness
```

## Update để demo

> “Community đã hoàn thành nội dung form đăng ký workshop. Tuy nhiên, form chưa thể mở vì đang chờ poster final từ Design. Nếu không có poster trước thứ Năm, kế hoạch truyền thông và tuyển volunteer sẽ bị lùi.”

**Expected extraction:**

```text
Completed:
- Nội dung form đăng ký workshop

Blocker:
- Chờ poster final từ Design

Affected work:
- Mở form đăng ký
- Kế hoạch truyền thông
- Tuyển volunteer

Deadline:
- Thứ Năm

Next action:
- Design Lead xác nhận ETA poster
```

Từ một update này, team chứng minh được AI chuẩn hóa thông tin, phát hiện dependency xuyên team và lưu context để tìm lại sau này.

***

# Đầu việc BA — ưu tiên đầu tiên

BA phải hoàn thành phần dưới đây **trước khi dev/AI dev đi sâu vào code**, vì đây là “contract” chung cho data, prompt, UI và rule engine.

## BA-P0.1 — Chốt định nghĩa dữ liệu

### A. Entity bắt buộc

| Entity | Ý nghĩa | Field tối thiểu |
|---|---|---|
| `SourceDocument` | Update hoặc meeting note gốc | `id`, `type`, `content`, `author`, `team`, `created_at` |
| `Task` | Công việc có thể theo dõi | `title`, `status`, `owner`, `team`, `deadline`, `source_quote` |
| `Blocker` | Điều kiện đang ngăn **một hoặc nhiều** work item cụ thể tiến hành/hoàn tất (CR-012: 1 blocker reference được nhiều task) | `title`, `type`, `affected_work` (1..n việc, ngăn cách `"; "`), `owner_or_dependency`, `deadline`, `source_quote` |
| `Decision` | Lựa chọn đã được xác nhận và lý do | `title`, `rationale`, `decided_by`, `decided_at`, `source_quote` |
| `Action` | Hành động follow-up sau khi thấy blocker | `title`, `assignee`, `due_date`, `linked_blocker` |
| `Person` *(CR-015)* | Người được mention trong record AI trích (owner, decided_by, dependency owner…) — **AI tự tạo**, dedupe tên gần giống bằng similarity | `name`, `team`, `auto_created`, `mention_source_ids` |
| `Team` *(CR-015)* | Team được mention trong record AI trích — **AI tự tạo**, dedupe như trên | `name`, `auto_created`, `mention_source_ids` |

**Schema thật = [`backend/app/models.py`](../../backend/app/models.py) — Schema v2 (UUID), Nam duyệt 18/07 (CR-016).** Bảng trên chỉ là mức nghiệp vụ tối thiểu; cột/kiểu cụ thể lấy theo models.py, vênh thì **models.py thắng**. Điểm chốt của v2:

- **Mọi PK/FK là `UUID`** (sinh phía Python `uuid.uuid4` — không cần pgcrypto, test SQLite chạy được). **Mọi tầng khác phải theo:** DTO trong `schemas.py`, response API, FE — id là **chuỗi UUID, không phải số**.
- Cột bổ sung so với bảng nghiệp vụ: `content_hash` + `ingested_at` (source — chống paste trùng, phân biệt ngày-trong-nguồn vs ngày nạp), `seed_key` (seed idempotent), `deadline_text` **và** `deadline_at` (backend quy đổi neo `source.created_at` — AI không quy đổi), `source_id` FK, `state` + `confirmed_at`/`confirmed_by`, `last_update_at` (R04 đếm cột này — seed phải set lùi >3 ngày), audit `entity_type`/`actor`/`provider`/`request_id`/`is_cache_hit` (DoD BTC), bảng `ExtractionRun` optional.
- `Person`/`Team` (CR-015) **chưa có trong models.py** — Lâm thêm cùng đợt pgvector; docstring models.py còn ghi confirm-gate cũ, ngữ nghĩa đọc theo CR-015 (`confirmed_by` = `system:auto` khi auto-commit).

### B. Enum phải chốt

```text
Task status:
todo | in_progress | blocked | done

Blocker type:
external_dependency | approval | resource_access | capacity | partial

Risk level:
watch | at_risk | high

Source type:
status_update | meeting_note | volunteer_briefing

Record state:
draft | confirmed
```

**CR-015:** `confirmed` do **hệ thống** đặt khi record qua schema validate + `source_quote` có thật trong nguồn (auto-commit, không còn người bấm Confirm). `draft` chỉ còn cho record **fail validate/thiếu quote** — vẫn không vào Pulse/Search. Người hậu kiểm sửa/xóa record `confirmed`, mọi thao tác vào audit log.

**Done khi:** BA gửi một trang glossary để mọi người dùng cùng thuật ngữ.

***

## BA-P0.2 — Chốt định nghĩa Blocker

Dùng định nghĩa đã thống nhất:

> **Blocker là một điều kiện được nêu rõ trong nguồn, hiện đang ngăn một hoặc nhiều công việc/phần việc cụ thể bắt đầu, tiếp tục hoặc hoàn tất. Điều kiện đó phải liên kết với ít nhất một work item và có source quote.**

### Cập nhật CR-012 (Lead chốt 17/07 — chi tiết: [CR.md](CR.md))

1. **Một blocker chặn được nhiều task.** Một blocker reference tới nhiều task khác nhau trong **một** record (`affected_work` liệt kê 1..n việc, ngăn cách `"; "` — quy ước đã chạy trong code, R02 đếm theo đó), **không tách thành nhiều record trùng**. Ví dụ chuẩn: dự án *Sự kiện VAIC 2026* — team Design làm banner chậm → **1 blocker** `external_dependency` chặn **3 task** của 3 volunteer (1 task đã trễ deadline, 1 task sắp trễ) → Radar hiện **một** card risk High (R02 + R06) link 3 task, next action cho Design Lead.
2. **Nguồn sinh blocker chỉ là meeting note + tin nhắn/update của volunteer** (`meeting_note`, `status_update`, `volunteer_briefing`). Không ingest tài liệu phòng ban khác; phòng ban khác (vd team Design) chỉ xuất hiện với vai trò dependency owner được nhắc đến trong update của volunteer.

### Quy tắc phân loại

| Tình huống | Nhãn |
|---|---|
| Chờ team khác bàn giao asset để mở form | `external_dependency` |
| Chờ lead phê duyệt form/budget | `approval` |
| Thiếu quyền truy cập/tài liệu/công cụ | `resource_access` |
| Owner không thể tiếp tục vì xung đột ưu tiên hoặc quá tải, có ảnh hưởng rõ đến task | `capacity` |
| Hoàn thành một phần nhưng deliverable cuối còn chờ dependency | `partial` |
| “Em thấy lo, nhiều việc quá” | Không phải blocker; `risk_or_concern` |
| “Cái này đang vướng” nhưng không rõ chặn việc gì | `insufficient_evidence` |

### Quy tắc deadline

- **Không cần deadline** để xác định có blocker hay không.
- Có deadline gần thì tăng risk level.
- Thiếu deadline thì gắn nhãn cần làm rõ, không tự đánh `High`.

**Done khi:** BA soạn 10 ví dụ text, trong đó ít nhất 5 blocker và 5 non-blocker để test prompt/AI.

***

## BA-P0.3 — Viết extraction contract

Đây là JSON contract mà AI Dev, Backend và UI cùng bám.

```json
{
  "summary": "string",
  "completed_items": [
    {
      "title": "string",
      "source_quote": "string"
    }
  ],
  "tasks": [
    {
      "title": "string",
      "status": "todo | in_progress | blocked | done",
      "owner": "string | null",
      "team": "string | null",
      "deadline_text": "string | null",
      "source_quote": "string"
    }
  ],
  "blockers": [
    {
      "title": "string",
      "type": "external_dependency | approval | resource_access | capacity | partial",
      "affected_work": "string — 1..n việc đang đứng, nhiều việc ngăn cách '; '",
      "dependency_owner_or_team": "string | null",
      "deadline_text": "string | null",
      "suggested_action": "string | null",
      "source_quote": "string"
    }
  ],
  "decisions": [
    {
      "title": "string",
      "rationale": "string | null",
      "decided_by": "string | null",
      "source_quote": "string"
    }
  ],
  "missing_information": ["string"]
}
```

### Quy tắc acceptance

- Không có trong source thì `null`.
- `source_quote` bắt buộc cho mọi task, blocker và decision.
- Không tự sinh owner, deadline, dependency hoặc decision rationale.
- Không chắc chắn thì đưa vào `missing_information`.
- `suggested_action` chỉ là đề xuất, không phải fact được trích xuất.
- `affected_work` chứa ≥1 việc (CR-012): một điều kiện chặn nhiều việc → gom vào **một** record blocker, các việc ngăn cách `"; "` — không tách thành nhiều blocker trùng. Rule R02 đếm số việc theo dấu `";"`.

**Done khi:** AI Dev có prompt + JSON schema; Backend có DTO/schema; UI có mock response.

***

## BA-P0.4 — Viết Risk Rule Matrix

BA không cần code rule engine, nhưng phải định nghĩa business rule để Dev làm đúng.

| Rule ID | Điều kiện | Risk level | Nội dung alert |
|---|---|---|---|
| R01 | Có blocker **bất kỳ loại nào** đang chặn work item *(CR-013 mở rộng — bản cũ chỉ 2 loại `external_dependency`/`approval` làm 3 loại còn lại tàng hình trên Pulse)* | At Risk | “Work item đang chờ dependency từ [owner/team]” |
| R02 | Blocker chặn từ 2 work item trở lên | High | “Một dependency ảnh hưởng nhiều công việc” |
| R03 | Task chưa done, deadline trong 48 giờ | At Risk | “Task gần deadline nhưng chưa hoàn thành” |
| R04 | Task không có update quá 3 ngày | Watch | “Task chưa có cập nhật gần đây” |
| R05 | Task thiếu owner hoặc deadline | Watch | “Thông tin trách nhiệm/kế hoạch chưa đầy đủ” |
| R06 | Blocker có deadline trong 24 giờ hoặc đã quá hạn | High | “Blocker cần được xử lý ngay” |
| R07 | Task chưa done, deadline ĐÃ QUA — kể cả không có blocker *(CR-013 khôi phục luật “quá hạn” của CR-008 bị rơi khi swap sang R01–R06)* | High | “Đã quá hạn, chưa có báo cáo hoàn thành” |

Quy tắc so hạn: **theo NGÀY, không theo giờ** (CR-013) — chi tiết quy đổi từng rule: `docs/BA/03_risk_rule_matrix.md §5`.

**Done khi:** có rule matrix được Nam duyệt; Dev chỉ cần map điều kiện vào code. → **Đã duyệt 17/07 đêm, matrix KHÓA: `docs/BA/03_risk_rule_matrix.md` (R01–R07).**

***

## BA-P0.5 — Seed data có quan hệ

BA tạo data demo **có câu chuyện**, không phải những update độc lập.

### Dataset tối thiểu

| Dữ liệu | Số lượng | Mục đích |
|---|---:|---|
| Status updates | 12 | Input cho AI Update Inbox và source evidence |
| Meeting notes | 3 | Decision Memory |
| Tasks | 12–15 | Pulse/risk rules |
| Blockers | 4–5 | Dependency chain |
| Decisions | 3 | Query “why” |
| Volunteers | 8 | Owner/role minh họa |
| Teams | 4 | Cross-team coordination |

### Năm tình huống cần có

1. **Full external blocker:** Poster chưa có → form registration chưa mở.
2. **Partial blocker:** Nội dung workshop đã xong, nhưng slide template chờ Design.
3. **Capacity blocker:** Operations Lead không chốt roster vì đang chạy một event khác; có deadline/tác động rõ.
4. **Non-blocker:** Volunteer nói “Em hơi lo vì tuần này nhiều việc” — hệ thống không đưa vào Blocker Radar.
5. **Multi-task blocker (CR-012):** Team Design làm banner chậm → **1 blocker** chặn **3 task** của 3 volunteer, 1 task đã trễ deadline, 1 task sắp trễ → Radar hiện một card High (R02 + R06) link đủ 3 task.

### Decision data cần có

| Question test | Evidence cần seed |
|---|---|
| “Why did we choose offline workshop?” | Meeting note nêu mục tiêu networking, venue partner hỗ trợ, hands-on session |
| “Who owns the poster issue?” | Status update/Task assign cho Design Lead |
| “When was the blocker first raised?” | Source update có timestamp sớm nhất |
| “What is blocking registration?” | Blocker + task dependency |
| “Why was registration capped at 150?” | Decision record có rationale |
| “What did we decide about X?” khi không có data | Test no-evidence guardrail |

**Done khi:** Dev import được JSON/CSV seed; UI có thể render Pulse trước khi tích hợp AI.

***

## BA-P0.6 — Viết UAT test cases

BA chuẩn bị ít nhất 12 case, chấm theo pass/fail.

| Nhóm | Test case | Kỳ vọng |
|---|---|---|
| Extraction | “Chờ Design gửi poster…” | Extract external dependency blocker |
| Extraction | “Em lo quá, nhiều việc…” | Không tạo blocker |
| Extraction | “Chờ Lead duyệt form…” | Extract approval blocker |
| Extraction | “Chưa làm roster vì đang phụ trách event khác…” | Extract capacity blocker nếu work item/tác động rõ |
| Extraction | Thiếu owner/deadline | Trả `null`, không đoán |
| Evidence | Blocker có source quote | Quote đúng với text input |
| Auto-commit *(CR-015 thay 2 case Confirm cũ)* | Extraction hợp lệ (đủ quote, qua validate) | Vào Pulse/Search NGAY, không cần thao tác người |
| Hậu kiểm *(CR-015)* | Người xóa/sửa một record đã lưu | Pulse/Search cập nhật theo; audit log ghi thao tác |
| Radar | Một dependency chặn 2 task | High risk |
| Radar | Task stale quá 3 ngày | Watch risk |
| Search | Câu hỏi có evidence | Trả lời + source |
| Search | Câu hỏi không evidence | “Chưa tìm thấy bằng chứng phù hợp…” |

**Done khi:** team có thể chạy checklist này trước khi quay demo.

***

# Checklist kỹ thuật song song

## AI Dev

- [ ] Test FPT API, model, latency.
- [ ] Viết prompt extraction theo contract BA.
- [ ] Ép valid JSON và validate schema.
- [ ] Viết prompt Memory Search: chỉ dùng evidence được retrieve.
- [ ] Implement no-evidence response cố định.
- [ ] Log model, latency, input/output ID; không log API key.
- [ ] *(CR-015)* Chọn model embedding + ngưỡng similarity: link blocker↔task cùng reference, dedupe Person/Team.
- [ ] *(CR-015)* Bỏ wording "draft proposal / you cannot confirm" trong prompt — extraction hợp lệ là commit thẳng.

## Backend/Data Dev

- [ ] Tạo PostgreSQL schema theo entity BA chốt.
- [ ] Seed dữ liệu JSON/CSV.
- [ ] `POST /extract` → *(CR-015)* auto-commit record hợp lệ ngay trong luồng này (giữ read-back + idempotent).
- [ ] ~~`POST /records/confirm`~~ *(CR-015 bỏ)* → thay bằng endpoint hậu kiểm: sửa/xóa record đã lưu.
- [ ] `GET /pulse`.
- [ ] `POST /search`.
- [ ] Implement R01–R07 (CR-013).
- [ ] *(CR-015)* Bật pgvector + cột embedding; bảng `person`/`team` auto-created có trace mention.
- [ ] Lưu audit: source created, extraction auto-committed, record edited/deleted (hậu kiểm), action created.

## UX/UI

- [ ] Một màn hình **Inbox**: input → kết quả extraction **đã lưu** (CR-015 — không còn nút Confirm) → hậu kiểm sửa/xóa tại chỗ.
- [ ] Một màn hình **Pulse**: 3 risk cards, evidence, next action.
- [ ] Một màn hình **Memory**: question → answer → source card.
- [ ] Hiển thị rõ badge `Auto-committed`, `Cần làm rõ` (fail-validate), `No evidence` (CR-015 thay `Confirmed/Draft`).
- [ ] Không thêm dashboard/chart không phục vụ 3 painpoint.

## DevOps/Integration

- [ ] Docker Compose: app + PostgreSQL.
- [ ] `.env.example`, không commit key.
- [ ] Deploy Ubuntu + Nginx + HTTPS.
- [ ] Seed command một lần.
- [ ] Test live URL bằng mạng ngoài.
- [ ] Backup fallback: video demo hoặc local seed mode.

***

# Thứ tự triển khai tối ưu

1. **BA chốt glossary, blocker rule, JSON contract và seed story.**
2. **Backend dựng schema + seed + Pulse rule-based.**
3. **UX dựng ba màn hình bằng mock data.**
4. **AI Dev nối FPT extraction vào Inbox.**
5. **Extraction auto-commit → DB → vector link blocker↔task + auto-create Person/Team → Pulse cập nhật** *(CR-015)*.
6. **Memory Search với evidence có sẵn.**
7. **UAT, deploy, quay demo, hoàn thiện pitch.**

## Mốc giao BA

**Trong 90 phút tới, BA cần bàn giao 4 artefacts:**

- [ ] `01_glossary_and_blocker_definition.md`
- [ ] `02_extraction_contract.json`
- [ ] `03_risk_rule_matrix.md`
- [ ] `04_seed_data_and_uat_cases.xlsx` hoặc `.csv`

Sau khi bốn artefacts này được Nam duyệt, đội **không đổi schema/định nghĩa blocker nữa** trừ bug nghiêm trọng. Đây là cách giữ scope không vỡ.