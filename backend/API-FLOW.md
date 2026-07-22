# API Flow — AIV Nexus backend (tài liệu SỐNG)

**Owner: Đức** (chủ OpenAPI — ai cần đổi contract thì nói Đức). Cập nhật file này MỖI KHI
đổi route/flow/hành vi lỗi — đây là nguồn cho phần architecture + API + demo flow của README.
Vẽ theo code THẬT tại thời điểm ghi ở [Changelog](#changelog) cuối file; lệch code ↔ file này = bug tài liệu, sửa ngay.

Canonical trên nó: DoD BTC (`docs/VAIC/guide_line_teams_VAIC_2026.md`) > `docs/VAIC/MVP.md` > `docs/BA/` > CR log (`docs/VAIC/CR.md`).

## Bảng route (`/api/v1`)

| Route | Việc | Audit event | Ghi chú |
|---|---|---|---|
| `GET /healthz` | ping + check DB | — | `{status, db}` |
| `POST /auth/login` | credential demo → set cookie `aiv_session` + trả `token` | — | credential CỐ Ý công khai cho BGK; sai → 401 |
| `POST /auth/logout` | xoá cookie session | — | `{ok: true}` |
| `POST /extract` 🔒 | paste → LLM → evidence gate → **auto-commit** (CR-015) → linking | `source_created` · `extraction_run` · `extraction_confirmed` (kèm `linking_errors` nếu có) · `extraction_failed` (khi LLM lỗi/quá hạn) | luồng mở màn demo |
| `POST /records/confirm` 🔒 | flip `draft`→`confirmed` (legacy — auto-commit rồi, chỉ còn cho draft sót) | `extraction_confirmed` (mode tay) | idempotent + read-back |
| `PATCH /records/{kind}/{id}` 🔒 | hậu kiểm sửa field nghiệp vụ (task: +`description`/`start_at`, CR-031) | `record_updated` | `source_quote`/`state`/`source_id`/`embedding` bất biến; sửa tay bump `last_update_at` (R04 tự lành, CR-032) |
| `DELETE /records/{kind}/{id}` 🔒 | hậu kiểm gỡ record sai | `record_deleted` | gỡ FK Action trước; read-back xác nhận đã xoá |
| `POST /tasks` 🔒 | tạo việc TAY (form Kho Dữ Liệu, CR-031/032) — `confirmed` ngay, KHÔNG `source_quote` | `task_created_manual` | `title`/`owner`/`start_at`/`deadline_text` bắt buộc; `end<start` hoặc deadline không parse → **422** tiếng Việt; read-back |
| `GET /pulse` | rule engine R01–R07 trên **confirmed** + AI giải thích top-3 | — | AI CHỈ giải thích, không tính risk |
| `POST /search` | hybrid retrieval (keyword ∪ vector top-k, kill-switch `SEARCH_VECTOR`, CR-022) trên **confirmed** → compose từ evidence | `search_answered` | fail-closed 2 lớp → refusal nguyên văn; fact-dedupe top-k (CR-033) |
| `POST /actions` 🔒 · `GET /actions` | follow-up có owner + deadline (DoD) | `action_created` | người nhập, không cần `source_quote`; GET public |
| `GET /audit` | đọc audit (desc, limit≤200) | — | bằng chứng LLM gọi thật: `provider`/`request_id` trong `extraction_run` |

**🔒 = đòi session demo** (vá gap 18/07, Nam duyệt — trước đó `/api/v1` public hoàn toàn, Traefik
route thẳng FastAPI qua mặt middleware page FE): endpoint **GHI** nhận session qua cookie
`aiv_session` (browser cùng origin gửi tự động — login FE là đủ) HOẶC `Authorization: Bearer
<token>` (token lấy từ body `POST /auth/login`, tiện curl/acceptance). Thiếu/sai → **401 một câu
tiếng Việt + `WWW-Authenticate: Bearer`, nổ TRƯỚC khi chạm DB/LLM** (không đốt credit). Endpoint
ĐỌC giữ public có chủ đích cho BGK xem nhanh. Token = HMAC-SHA256(`DEMO_SESSION_SECRET`, payload
cố định) — CÙNG scheme với FE `lib/auth.ts` (Nam), login ở FE hay API đều dùng được cả hai phía;
đây là demo gate, KHÔNG phải auth đầy đủ (MVP.md out-of-scope, forget-password = roadmap BA-D-002).

**Route khác đang LIVE (ngoài bảng cốt lõi — đầy đủ ở `GET /openapi.json`):** `GET /notifications` ·
`POST /notifications/{id}/read` 🔒 (chuông nhắc hạn/điểm nghẽn) · `GET /sessions` · `GET /sessions/export`
(trace phiên cho audit). Và `POST /records/{kind}/{id}/refine` 🔒 — **DORMANT**: chưa có FE gọi, v0 dùng
lại extractor *tạo* nên có thể set field không nhắc tới (ngõ cụt chat-refine, chờ refine-prompt Đông+Phượng);
giữ trong contract nhưng **KHÔNG dùng cho demo**.

## 1. `POST /extract` — luồng chính (CR-015 auto-commit)

```mermaid
flowchart TD
    A["Paste update"] --> B["Lưu SourceDocument (flush)"]
    B --> C{"LLM extract<br/>budget 45s"}
    C -- "lỗi / quá hạn" --> C1["rollback source<br/>audit extraction_failed<br/>503 một câu tiếng Việt"]
    C -- ok --> D{"Evidence gate<br/>source_quote NFC có trong nguồn?"}
    D -- "fact không trích được" --> D1["LOẠI record →<br/>missing_information<br/>ghi evidence_rejected vào audit"]
    D -- pass --> E["AUTO-COMMIT task/decision<br/>state=confirmed, system:auto"]
    E --> F["commit + audit<br/>source_created + extraction_run"]
    F --> G{"Linking từng blocker<br/>dedupe → link↔task → Person/Team"}
    G -- "1 đơn vị gãy" --> G1["rollback phần dở<br/>log ERROR + linking_errors<br/>LÀM TIẾP đơn vị khác"]
    G -- ok --> H["audit extraction_confirmed<br/>LUÔN ghi, kèm linking_errors"]
    G1 --> H
    H --> I["READ-BACK record_ids từ DB<br/>chỉ báo thứ đọc lại được"]
    I --> J["200: extraction + record_ids<br/>+ provider + request_id"]
```

Bất biến giữ trong luồng này: fact không có `source_quote` thật **không bao giờ chạm DB**;
`record_ids` là read-back (không claim phần chưa verify); audit đi cùng transaction với ghi.

## 2. `GET /pulse`

```mermaid
flowchart LR
    A["Query CHỈ state=confirmed<br/>tasks + blockers + decisions"] --> B["Rule engine R01–R07<br/>deterministic, KHÔNG AI"]
    B --> C["Sort: high → at_risk → watch"]
    C --> D{"AI explain top-3<br/>budget 8s/card"}
    D -- "lỗi / quá hạn" --> D1["fail-soft: card vẫn hiện<br/>ai_explanation=null, log warning"]
    D -- ok --> E["risk_cards + confirmed_items"]
    D1 --> E
```

`draft` không bao giờ vào đây (bất biến không cắt). AI chỉ điền `ai_explanation` — không đổi level/alert/rules.

## 3. `POST /search`

```mermaid
flowchart TD
    A["Câu hỏi"] --> B["NFC-normalize + keyword<br/>trên state=confirmed"]
    B -- "0 hit" --> R["REFUSAL nguyên văn:<br/>Chưa tìm thấy bằng chứng phù hợp...<br/>audit no_evidence"]
    B -- "có hit" --> C["Evidence blocks EV-i<br/>dedupe quote+source"]
    C --> D{"compose_search_answer<br/>budget 30s"}
    D -- "exception / quá hạn" --> R
    D -- "answer=None (citation ngoài evidence)" --> R
    D -- ok --> E["200: answer + CHỈ sources<br/>thực sự được trích (used_ids)<br/>+ provider + request_id"]
```

Fail-closed 2 lớp: mọi đường lỗi đều về refusal — **không bao giờ bịa câu trả lời** (Q6 là điểm chấm).

## 4. Hậu kiểm (CR-015 — thay confirm gate tiền kiểm)

`PATCH /records/{kind}/{id}`: validate trọn gói → chỉ sửa field nghiệp vụ → audit `record_updated`
(chỉ khi có thay đổi thật — idempotent) → commit → **read-back** trả record từ DB.
`DELETE`: gỡ FK `Action.linked_blocker_id` → xoá → audit → read-back xác nhận **đã thật sự xoá** (còn = 500).

## 5. Chính sách lỗi & timeout (tầng API, env-tunable)

| Biến env | Mặc định | Áp cho | Khi quá hạn |
|---|---|---|---|
| `LLM_EXTRACT_TIMEOUT_S` | 45 | call LLM trong `/extract` | 503 một câu + audit `extraction_failed` |
| `LLM_SEARCH_TIMEOUT_S` | 30 | compose trong `/search` | refusal nguyên văn |
| `LLM_EXPLAIN_TIMEOUT_S` | 8 | mỗi card explain `/pulse` | card hiện không kèm AI |
| `LLM_EMBED_TIMEOUT_S` | 8 | embed trong extract | record vẫn lưu, linking bỏ qua vector |

Lỗi ngoài dự kiến bất kỳ → catch-all 500 JSON một câu tiếng Việt; **traceback chỉ vào log server**
(DoD: không stacktrace trên UI). Adapter LLM (Đông) có retry/cache/fallback riêng bên dưới các budget này.

### Giới hạn biết trước (roadmap — BA-D-002)

- **Paste cùng một update bằng NHIỀU CÁCH DIỄN ĐẠT → `affected_work` cộng dồn biến thể** (blocker
  "chặn 3 việc" thành "chặn 10"). Paste Y HỆT thì idempotent (đã verify — `merge_affected_work`
  dedupe exact sau NFC). Máy không tự biết 2 cách diễn đạt là một việc nếu không so ngữ nghĩa;
  dedupe theo embedding-threshold bị TỪ CHỐI trước freeze (mistune → gộp nhầm 2 việc THẬT khác
  nhau = mất data vô hình, tệ hơn noise nhìn thấy — cùng lý do deviation no-threshold của search).
  **Vận hành hiện tại:** demo paste 1 lần theo run-book; lỡ phình → hậu kiểm
  `PATCH /records/blocker/{id}` sửa `affected_work` (có vết audit — chính là câu chuyện "AI sai
  thì sao"). **Roadmap:** semantic merge affected-items sau freeze, có bộ eval riêng.

- **Hạn TƯƠNG ĐỐI trong record paste-live chưa quy đổi** (~~toàn bộ deadline_at NULL~~ →
  **CR-027 chiều 18/07**: ngày TƯỜNG MINH "19/7"/"25/8/2026" ĐÃ resolve → `deadline_at`,
  R03/R06/R07 thấy được record paste sống; PATCH đổi `deadline_text` cũng re-resolve). Mốc
  tương đối ("mai", "thứ 6 tuần sau") CỐ Ý không đoán — đoán sai làm R06 bắn oan, tệ hơn thiếu
  → vẫn NULL, rule im lặng như cũ; parser tiếng Việt đầy đủ là roadmap. Engine guard None sẵn.

## Changelog

- **19/07** (Đức — đồng bộ doc theo slice `[lam→duc]` CR-031/032/034 + CR-033 của mình) — **API
  contract mở rộng, đã LIVE + smoke**: (1) `POST /tasks` — tạo việc TAY (form Kho Dữ Liệu), task
  người nhập vào `confirmed` ngay, KHÔNG cần `source_quote` (CR-031 để `source_quote` nullable);
  `title`/`owner`/`start_at`/`deadline_text` bắt buộc; `end<start` hoặc deadline không parse → **422**
  tiếng Việt; audit `task_created_manual`; read-back. (2) `PATCH /records/tasks` + `POST /actions` mở
  thêm `description`/`start_at` (task) và `actions.description` (CR-034); mọi đường sửa tay bump
  `last_update_at` → R04 "lâu không cập nhật" tự lành. (3) `POST /search` **fact-dedupe top-k** trước
  khi cắt (CR-033): bản sao cùng title không còn chiếm trọn vector top-k — defense-in-depth sau khi
  Nam dọn data trùng (guard `2ae0111`). Bảng route trên + README §4 đã đồng bộ.

- **18/07 ~20:30** (Đức, blocker-fix sau freeze — dispatch Đông PART 2) — **search evidence mang
  attr `deadline` + dedupe theo record**: (1) `_retrieve`/`_vector_hits` thread `deadline_text`
  verbatim → facade render attr `deadline` (chỉ khi có giá trị — vắng attr nghĩa "không có hạn
  ghi nhận" theo rule 8 prompt v1.2.0; thiếu nó model trả lời SAI "chưa ghi nhận hạn" cho record
  CÓ hạn). (2) Dedupe evidence đổi key `(quote, sid)` → `(quote, sid, title)`: task + blocker
  extract từ CÙNG một câu chia sẻ quote+source, key cũ nuốt block record đứng sau ⇒ mất
  record_title/owner/deadline (proof live: "Hạn export danh sách volunteer?" refuse oan →
  sau fix trả "tuần này" + người phụ trách). Chỉ TĂNG evidence — không tạo refusal mới.
  3 file (`search.py` + `facade.py` [duc→duydong] + test), suite PG **186 pass**, redeploy + smoke xanh.

- **18/07 ~16:30** (Đức) — **POST /actions nhận `linked_task_id` + `task_patch` (additive)**:
  giao follow-up từ TASK card VÀ cập nhật chính task đó (owner/status/deadline_text…) trong
  CÙNG MỘT transaction — cùng đậu cùng rớt (422 patch sai → action cũng KHÔNG tạo, không mồ
  côi). task_patch đi qua ĐÚNG `apply_record_patch` của hậu kiểm (refactor từ PATCH /records —
  2 đường 1 bất biến: whitelist, chặn null, CR-027 re-resolve deadline); audit đủ 2 vết
  (`action_created` kèm linked_task_id + `record_updated` via:"action"); response read-back
  task sau commit. `linked_task_id` KHÔNG có cột trên bảng actions (không đổi schema trước
  freeze — ghi audit; cột riêng roadmap). 5 test mới, suite PG **180 pass**, verify live.

- **18/07 ~15:45** (Đức) — **RiskCard hiển thị đủ "ai/khi nào"**: thêm 2 field additive `owner`
  (task — card thiếu nó làm UI tưởng CHƯA GÁN dù record đã gán) + `deadline_text` (task+blocker —
  FE hết rơi nhãn mặc định "Chưa lên lịch" sai). Verify live: card "Implement chatbot" mang
  owner + hạn; 171 PG pass. **FE cần sửa kèm (Nam):** render owner/deadline_text mới; dùng
  `source_label` thay ISO thô (BA-D-012); gộp nhãn trùng nghĩa (level "Sát hạn/Có rủi ro" +
  alert "Sắp tới hạn…" đang lặp 3 tầng).

- **18/07 ~15:00** (Đức) — **CR-027 resolver deadline tối thiểu**: `app/deadline.py` quy đổi
  ngày TƯỜNG MINH trong `deadline_text` → `deadline_at` (12:00 +07, neo năm theo ngày nguồn,
  wrap +1 năm; tương đối KHÔNG đoán). Gắn ở extract auto-commit + hậu kiểm PATCH (re-resolve
  khi đổi hạn, audit cả cặp). 9 test parser + suite PG 151 pass; live: paste "hạn 19/7/2026"
  → Pulse `at_risk [R03]` — task paste sống có hạn gần GIỜ LÊN radar.

- **18/07 ~14:15** (Đức) — **FEAT-05 biên**: `ActionCreate` nhận `author` optional (người GIAO
  việc — additive, FE chưa gửi vẫn chạy) → audit `action_created` mang `author` +
  `linked_blocker_id` (vết "ai giao việc" hết đứt). Verify sống: audit row `author` đọc lại từ DB.

- **18/07 ~tối** (Đức) — engine: `_vn_date()` cho vế deadline (residual của fix `359f8fe` —
  PG session UTC nên `.date()` thô = ngày UTC, hạn rơi 00:00–06:59 VN lệch −1 ngày → R06/R07
  bắn oan). Hạn giờ so theo ngày VN CẢ HAI vế; data live hiện 0/16 row dính biên = zero đổi
  behavior, 3 test boundary. `/pulse` thêm key additive **`counts`** {documents, tasks_done,
  tasks_total, blockers_active} (A1b Nam, Đức review OK) — KPI strip FE khỏi gọi `/repository`.

- **18/07 ~15:15** (Đức) — **CR-024 CHỐT wording + semantics**: engine chỉ propagate `source_id`
  (CR-024c Đông `dc6e1dd` — `created_at` LUÔN lấy từ SỰ KIỆN NGUỒN trong `fill_source_labels`,
  tasks/blockers không có cột created_at); nhãn nguồn final theo sign-off Phượng (`7565674`):
  `"Cập nhật từ {tên} · dd/mm"` · `"Biên bản họp…"` · `"Ghi chú volunteer…"`, loại lạ/None →
  `"Nguồn"` — map khớp 1-1 `frontend/src/lib/wording.ts`, KHÔNG lộ enum thô (BA-D-012).

- **18/07 ~14:30** (Đức) — **CR-024**: `RiskCard` /pulse thêm 3 field additive `source_id` ·
  `source_label` ("Update Lan · 14/07" — chữ chờ Phượng chốt) · `created_at` (ISO, = thời điểm
  sự kiện nguồn vì tasks/blockers không có cột created_at) — FE lọc Pulse theo "sự kiện tạo".
  Engine propagate id `[duc→duydong]`, label/timestamp điền ở `pulse.py` (1 query batch,
  fail-soft null). Card không nguồn → 3 field null.

- **18/07 ~13:45** (Đức) — stopword list lớn cho retrieval `/search`: clone `app/data/stopwords_vi.txt`
  (github.com/stopwords/vietnamese-stopwords, 1942 dòng) + `app/data/stopwords_en.txt`
  (github.com/stopwords-iso/stopwords-en, 1298 dòng), load qua `app/stopwords.py` — chỉ entry 1 từ
  (1571 cụm nhiều từ bị loại vì tokenizer tách whitespace), normalize NFC CHUNG với evidence gate,
  fail-soft về bộ tối thiểu nếu thiếu file. Retrieval 2 LƯỢT: lượt 1 list lớn (precision — bớt
  evidence rác từ "được"/"làm"/"trong" match mọi record), không hit → lượt 2 bộ tối thiểu cũ —
  bất biến: KHÔNG tạo refusal mới so với demo đã rehearse. 7 test offline + suite PG 120 pass.
- **18/07 ~11:30** (Đức) — demo gate `/api/v1` (Nam duyệt): thêm `POST /auth/login|logout` (cùng
  scheme HMAC với FE — `app/auth.py` khớp `lib/auth.ts`); endpoint GHI (extract · records
  confirm/PATCH/DELETE · actions POST) đòi session, ĐỌC giữ public; compose truyền `DEMO_*` vào
  api; `make smoke` login trước + assert 401 khi không session. FE cần xử lý 401 (nhắn Tú).
- **18/07 ~11:00** (Đức) — theo reply team: wording câu 503 chốt bởi Phượng ("Hệ thống đang bận hoặc gặp sự cố khi xử lý…"); BỎ fallback scripted trong `llm_client.extract` (audit Đông — ImportError giờ nổ to → 503 + audit, không trả dữ liệu giả); xoá `embed()`/`_scripted_embed()` chết; wire `ensure_immutability_triggers` (Lâm) vào startup — DB chặn UPDATE/DELETE trên `source_documents` + `audit_log`.
- **18/07 ~08:15** (Đức) — bản đầu, vẽ theo code sau: review takeover OK + `acc9890` (3 fix ổn định) + `5c45eb9` (linking fail-soft per-unit, Đông duyệt) + `0e98da7` (timeout budget + 500 tử tế) + CR-015/017/020 đã live.
