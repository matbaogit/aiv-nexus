# Change Request Log — AIV Nexus

**Chủ:** Lead (Nam). Mọi thay đổi scope/schema/định nghĩa sau khi khóa phải có một dòng ở đây.
File này **thay thế** `11_APPROVAL_AND_CHANGE_LOG.md` bên `../vaic-mba/` — từ CR-011 trở đi, KHÔNG tra cứu hay cập nhật log bên vaic-mba nữa.

---

## CR-011 — Swap canonical về MVP.md (17/07 tối) — ĐÃ ÁP DỤNG

- **Nguồn sự thật hiện hành:** `docs/VAIC/MVP.md` + DoD BTC (`docs/VAIC/guide_line_teams_VAIC_2026.md`) + 4 artefact BA trong `docs/BA/`.
- Bộ plan nghiên cứu `../vaic-mba/VAIC_CROSS_TEAM_OPS_RESEARCH_v1.1/` (Human Lock, Solution Pack, manifest, 10_IMPLEMENTATION_PLAN) chuyển trạng thái **ARCHIVE — chỉ tham khảo, không phải nguồn sự thật, agent không được đọc để lấy schema/scope**.
- Docs viết trước CR-011 (`docs/PRD.md`, `docs/ARCH.md`, `docs/EXECUTION-PLAN.md`, `docs/FEATURES/`, `docs/RESEARCH-*`) giữ lại để tham khảo, có banner SUPERSEDED; khi vênh thì thứ tự thắng: **DoD BTC > MVP.md > artefact BA (`docs/BA/`) > `docs/TASKS/` > docs cũ**.
- 10 skill kiến trúc cũ trong `.claude/skills/` dán nhãn `DEPRECATED CR-011`; 3 skill re-scope còn hiệu lực (rule engine R01–R06, Pulse, fixture/UAT).

## CR-012 — Ngữ nghĩa Blocker: đa task + giới hạn nguồn (17/07, Lead chốt)

Áp dụng **trước** khi khóa 4 artefact BA (glossary đang NHÁP) — không phải mở lại lock.

### 1. Một blocker chặn được NHIỀU task

- `Blocker.affected_work` chứa **1..n work item**; một blocker reference tới nhiều task khác nhau trong **một** record, **không** tách thành nhiều record blocker trùng lặp.
- **Wire format giữ nguyên như code đang chạy:** chuỗi, nhiều việc ngăn cách `"; "` ([models.py](../../backend/app/models.py) đã ghi chú `1..n work item, ngăn cách ";"`; [rules/engine.py](../../backend/app/rules/engine.py) R02 đếm số việc theo dấu `";"`; seed mẫu đã có blocker chặn 3 việc). **Không đổi schema/DB** — CR này chuẩn hóa ngữ nghĩa vào docs, không phải migration.
- Rule engine giữ nguyên: R02 (blocker chặn ≥2 work item → High) giờ có ngữ nghĩa được chốt chính thức.

**Ví dụ chuẩn (dùng cho seed + demo):** Dự án *Sự kiện VAIC 2026* — team Design làm banner chậm → tạo **1 blocker** `external_dependency` (dependency owner: team Design) chặn **3 task** của 3 volunteer; trong đó 1 task **đã trễ deadline**, 1 task **sắp tới deadline**. Kỳ vọng Radar: **một** blocker card link 3 task, risk High (khớp R02 + R06), kèm next action cho Design Lead — không phải 3 blocker rời.

### 2. Nguồn sinh blocker: CHỈ meeting note + tin nhắn/update của volunteer

- Blocker chỉ được trích xuất từ `SourceDocument` loại `meeting_note`, `status_update`, `volunteer_briefing` do **volunteer/team trong dự án** gửi.
- **Không ingest tài liệu của phòng ban khác** làm nguồn. Phòng ban khác (vd team Design) chỉ xuất hiện với vai trò **dependency owner được nhắc đến trong** update của volunteer — không phải nguồn dữ liệu.

### Impact — ai phải sync (owner tự sửa phần mình)

| Chỗ | Owner | Việc |
|---|---|---|
| `docs/VAIC/MVP.md` (entity, định nghĩa, contract, seed) | Lead | ✅ đã sửa cùng CR này |
| `docs/BA/01_glossary_and_blocker_definition.md` §1, §3 | Phượng | định nghĩa/entity: `affected_work` = 1..n việc (ngăn cách `"; "`); thêm ghi chú nguồn sinh blocker (mục 2 dưới) |
| `docs/BA/02_extraction_contract.json` | Phượng (+Duy Đông) | description của `affected_work`: nói rõ 1..n việc ngăn cách `"; "`, chặn nhiều việc → MỘT record |
| `llm/prompts/extraction.md` | Duy Đông | thêm rule: một điều kiện chặn nhiều việc → 1 blocker duy nhất, `affected_work` nối `"; "`; cấm tách bản ghi trùng |
| `backend/app/schemas.py`, `models.py`, rule engine | Duy Đông / Lâm | **không đổi** — code đã đúng quy ước `";"` |
| `fixtures/seed/` | Lâm (nội dung Phượng duyệt) | bảo đảm có kịch bản CR-012: 1 blocker Design/banner chặn 3 task, 1 trễ + 1 sắp trễ deadline |
| UI Pulse/Inbox | Tú | blocker card hiển thị danh sách việc bị chặn (split `";"`), một card — không nhân bản card theo việc |

## CR-013 — Rule matrix R01–R07, Nam duyệt & KHÓA (17/07 đêm)

Ra đời từ review của Lead trên `docs/BA/03` + `04`. Ba quyết định:

1. **R01 mở rộng cho MỌI loại blocker** (trước: chỉ `external_dependency`/`approval`). Lý do: theo bản hẹp, blocker `resource_access`/`capacity`/`partial` không trúng rule nào — ca B-03 tàng hình hoàn toàn khỏi Pulse.
2. **So hạn theo NGÀY, không theo giờ** — R03 = deadline hôm nay/mai chưa qua; R06 = hôm nay hoặc đã qua; R07 = đã qua hẳn (< hôm nay). Trước đó offset seed cấp ngày nhưng rule viết "24h/48h" → kết quả Pulse đổi theo giờ chạy demo. Chi tiết: `docs/BA/03_risk_rule_matrix.md §5`.
3. **Duyệt R07** (task quá hạn chưa done, kể cả không blocker → `high`) — khôi phục luật "quá hạn" của CR-008 bị rơi khi CR-011 swap sang R01–R06.

**Matrix `docs/BA/03_risk_rule_matrix.md` từ đây KHÓA (R01–R07).**

| Chỗ | Owner | Việc |
|---|---|---|
| `docs/BA/03_risk_rule_matrix.md`, `docs/VAIC/MVP.md` BA-P0.4 | Lead | ✅ đã sửa cùng CR này |
| `.claude/skills/implement-deterministic-rule-engine` + `render-operations-pulse` | Lead | ✅ đã sửa R01-R06 → R01-R07, validator errors=0 |
| `backend/app/rules/engine.py` | Lâm | implement R07 + đổi điều kiện R01 (mọi loại) + so hạn theo ngày |

## CR-014 — Seed & demo arc theo chỉ đạo Lead (17/07 đêm)

**Nguyên tắc Lead chốt:** seed **không ràng buộc** cách tạo task — task seed thẳng vào DB không cần update nguồn, và **được tạo về quá khứ** (backdate `created_at`/deadline) để UI hiện đủ các ca. Áp vào `docs/BA/04_seed_data_and_uat.md`:

- **Demo arc:** U-01 + B-01 + T-01 **không nạp vào seed** — để dành paste sống mở màn demo (UAT-04): extract → auto-commit (CR-015) → Pulse mọc card R02 `high` trước mắt judge. Tránh luôn lỗi bản sao B-01 nếu vừa seed vừa paste. UAT-03 đếm sau seed: 11 update · 14 task · 4 blocker; sau UAT-04 đủ 12 · 15 · 5.
- **B-02/T-05 deadline `T+1` → `T-1`** ("mai" neo tại U-06 viết ở `T-2` → đã quá hạn) — khớp so-hạn-theo-ngày, R06 nhả deterministic; T-05 trúng thêm R07.
- **T-02, T-03, T-11, T-15 seed thẳng** không qua update; card của chúng lấy evidence là bản ghi task (luật source_quote chỉ áp cho record từ extraction). T-02/T-03 `created_at` `T-5` → trúng thêm R04 `watch`, UAT không tính fail.
- **U-09/T-08 đổi Trang → Khoa** — Trang thuộc Nội dung, tự team chặn mình làm hỏng chuyện cross-team của B-05; Khoa (Truyền thông) chờ Nội dung mới đúng.
- T-13 `todo` → `in_progress` (khớp lời thoại U-02); bảng UAT thêm cột Kết quả.

| Chỗ | Owner | Việc |
|---|---|---|
| `docs/BA/04_seed_data_and_uat.md` | Lead | ✅ đã sửa cùng CR này (Phượng còn mỗi việc sửa giọng §3, không đổi nghĩa/mapping) |
| `backend/app/seed.py` + `fixtures/seed/` | Lâm | seed theo bản 04 mới: bỏ U-01/T-01/B-01 khỏi seed, offset ngày, 4 task seed thẳng |
| Demo script / video | Tú + Lead | mở màn bằng paste U-01 sống |

## CR-011 — bổ sung 17/07 đêm: dọn reference vaic-mba còn sót trong skill pack

Agent bị tắc vì skill pack còn trỏ về tài liệu ARCHIVE bên `../vaic-mba/`. Đã dọn (validator `errors=0` sau sửa):

- 7 file `references/research-map.md` của các skill hiện hành: dòng "Canonical project sources: locked Solution Pack, Implementation Plan…" → thay bằng chuỗi canonical CR-011 (debai + DoD > MVP.md > docs/BA > docs/TASKS), ghi rõ pack cũ ARCHIVED không được đọc/chờ.
- `SKILL_MANIFEST.yaml`: gỡ 4 cạnh `depends_on` trỏ vào skill DEPRECATED (`design-prompt-registry`, `classify-retry-recovery`, `implement-deterministic-rule-engine` → `[]`; `build-fixture-evaluation-harness` → depends rule engine) — trước đó mọi skill hiện hành đều chờ artifact của skill deprecated, thứ không bao giờ tồn tại → BLOCKED vĩnh viễn.
- `CLAUDE.md`: bỏ chỉ dẫn entrypoint `build-aiv-nexus-harness` và gate `reconcile-existing-runtime-schemas` (đều DEPRECATED); làm phần nào gọi thẳng skill phần đó.

## CR-015 — Bỏ human confirm; vector search link blocker↔task; auto-create Person/Team (18/07, Lead chốt)

**Ba quyết định (nguyên văn ý Lead):** P0 bỏ human confirm; dùng vector search để tìm blocker cùng reference task; AI tự tạo người và team được mention từ các note do AI trích xuất.

### 1. Bỏ human confirm khỏi critical path (P0.1)

- Record AI trích xuất **hợp lệ** (qua schema validate + có `source_quote` thật trong nguồn) được **auto-commit thẳng vào memory** và vào Pulse/Search ngay — không còn bước người bấm Confirm.
- Enum `record state` giữ `draft | confirmed`: `confirmed` giờ do **hệ thống** đặt khi record qua validate; `draft` chỉ còn cho record **fail validate/thiếu quote** — vẫn không vào Pulse/Search.
- Human oversight chuyển từ **tiền kiểm (gate)** sang **hậu kiểm**: người sửa/xóa record sau khi đã vào memory; audit log ghi cả auto-commit lẫn thao tác hậu kiểm. Read-back verification + idempotent commit **giữ nguyên**.
- Guardrail còn lại KHÔNG đổi: `source_quote` bắt buộc, không suy diễn (`null` + `missing_information`), no-evidence refusal, AI không tự gửi message/giao việc.

### 2. Vector search link blocker ↔ task cùng reference

- Dùng embedding + vector search để **match `affected_work` của blocker với các record Task** nó reference (thay vì khớp chuỗi), và để **gom các blocker mới trích cùng reference một task** về đúng blocker/task hiện có (chống trùng lặp khi nhiều note nói về cùng một điều kiện chặn).
- Khuyến nghị hiện thực ít xâm lấn nhất: **pgvector trên Postgres 16 sẵn có** — không thêm service mới, không đổi hạ tầng. Gỡ dòng "không vector DB" khỏi *Không làm P0*; phạm vi vector **chỉ** cho linking/dedupe này — vẫn KHÔNG knowledge graph, KHÔNG multi-agent; Memory Search giữ cơ chế evidence hiện tại.

### 3. AI tự tạo Person/Team được mention

- Từ các record AI trích (owner của task, `dependency_owner_or_team` của blocker, `decided_by`, author…), hệ thống **tự tạo entity `Person` và `Team`** khi được mention — không cần người tạo trước.
- Ràng buộc: entity auto-created phải **truy vết được về mention trong nguồn** (giữ tinh thần source_quote); dedupe tên gần giống (dùng chung cơ chế vector/similarity ở mục 2) để "chị Hà" không thành 3 người.

### Xung đột đã xử lý trong docs (Lead-owned) — sửa cùng CR này

`docs/VAIC/MVP.md` (flow, P0 table, Không-làm, enum, entity, UAT, checklist) · `docs/VAIC/guide_line_teams_VAIC_2026.md` (DoD + guardrail + out-of-scope, annotate CR-015) · `docs/TASKS/00_OVERVIEW.md` (E2E flow, acceptance, cut-line "không bao giờ cắt", guardrail) · `CLAUDE.md` (3 bullet harness: human approval / vector results / proposed-only).

### Impact — ai phải sync (owner tự sửa phần mình)

| Chỗ | Owner | Việc |
|---|---|---|
| `backend` confirm gate (`POST /records/confirm`, commit e06427f vừa build tối 17/07) | Đức | chuyển thành auto-commit sau validate + endpoint hậu kiểm (sửa/xóa record); giữ read-back + idempotent + audit. **Là rework đáng kể — Đức ước lượng lại trước CP2** |
| `backend/app/models.py` + migration | Lâm | bảng `person`, `team` (auto-created, trace mention) + bật `pgvector` + cột embedding cho task/blocker |
| Embedding + linking/dedupe | Duy Đông (+Lâm) | chọn model embedding (FPT/local), ngưỡng similarity link blocker↔task, dedupe person/team |
| `llm/prompts/extraction.md` | Duy Đông | bỏ wording "draft proposal for a human to review / you cannot confirm" (rule 6) — thay bằng auto-commit + hậu kiểm |
| UI Inbox/Pulse | Tú | bỏ nút Confirm; Inbox thành màn "đã lưu + hậu kiểm sửa/xóa"; badge `Draft/Confirmed` → `Auto-committed`/`Cần làm rõ` |
| `docs/BA/01` §2/§6 (luật "AI không confirm", "draft không vào Pulse/Search") | Phượng | viết lại theo CR-015 (draft = fail-validate); 2 UAT case Confirm → case auto-commit + case hậu kiểm |
| `.claude/skills/implement-human-approval-gates` | ai rảnh, theo LUẬT SỬA SKILL | dán nhãn `DEPRECATED CR-015` + chạy validator `errors=0` (đừng sweep khi session khác đang đụng skills) |
| `docs/BA/04` + demo script (CR-014 mở màn bằng paste sống → **Confirm** → Pulse) | Phượng + Tú + Lead | sửa lời thoại demo: paste sống → extraction **tự lưu** → Pulse mọc card, không còn thao tác bấm Confirm (UAT-04) |
| Pitch/demo script | Lead + Tú | câu chuyện guardrail đổi: từ "human-in-the-loop trước khi ghi" → "evidence-gated auto-commit + hậu kiểm + audit đầy đủ" |

**Rủi ro Lead đã cân nhắc khi chốt:** không còn gate người duyệt → extraction sai vẫn vào Pulse/Search cho tới khi hậu kiểm; chốt dựa vào 4 lớp còn lại (schema validate, source_quote phải có thật trong nguồn, no-evidence refusal, audit + hậu kiểm). Demo cần soạn kịch bản cho câu hỏi "AI sai thì sao?" theo hướng này.

## CR-025 — API thật cho màn Kho Dữ Liệu (18/07 tối, Lead chốt & tự build, 1 vòng codex)

**Lý do:** UI repository (Lead thiết kế ở docs/mockup, CR-023) chạy mock, gọi 4 API không tồn tại → lật seam là vỡ. Lead chốt: màn này bổ trợ "extend business" (rubric Startup/Feasibility) — làm thật.

- **`GET /api/v1/repository`** (mới, read-only, **đòi session** — codex chặn không cho public vì snapshot chứa content đầy đủ; BGK vẫn xem được vì FE tự login demo): trả `RepositorySnapshot` đúng shape FE — documents/tasks/blockers/decisions/dependencies/persons/teams; derive giống mock (title câu đầu ≤80, progress QUY ĐỔI từ status 100/50/25/0 — không phải tiến độ thật); dependencies từ `affected_work` (trim/dedupe) + enrich nhãn task từ `blocker_task_links` THẬT (không tính similarity mới lúc query). **Person/Team auto-create (CR-015 §3) lần đầu hiện hình trên UI** (mention_count). Sort ổn định + cap 200. 5 test mới — suite PG 139 pass. Verify live: 401 khi không token; snapshot 22 docs/16 tasks/10 deps/10 persons/4 teams.
- **3 hành động ghi của UI map về API có sẵn, KHÔNG endpoint ghi mới:** slider tiến độ → quy % ra status → `PATCH /records/tasks` (ghi chú rõ trên UI là quy đổi); nút "Đánh dấu đã tháo gỡ" **ẨN** (schema chưa có `resolved`; codex chặn phương án DELETE vì phản bội institutional memory — roadmap); nút **xóa tài liệu gốc BỎ HẲN** — source bất biến (immutability trigger), thay bằng dòng chữ trust "nguồn gốc bất biến".
- Mock bổ sung `patchRecord` cho khớp surface http (Inbox Sửa P0.5 dùng chung).
- ⚠️ **Landmine seam còn lại (Tú xử khi lật P0.9):** mock `deleteRecord` nhận kind SỐ ÍT (`"task"`) — http nhận SỐ NHIỀU (`"tasks"`): Inbox đang gọi theo mock, lật seam phải đổi kind, không thì Gỡ hỏng.

| Chỗ | Owner | Việc |
|---|---|---|
| `backend/app/routers/repository.py` + main.py + test | Nam build | **Đức review** (phân vùng routers) |
| `frontend` http.ts/mock.ts/types.ts/AppSidebar/repository page | Nam build trên nền UI Tú | **Tú review** + xử landmine kind số ít/nhiều khi lật seam |
| Pitch | Nam+Phượng | Kho Dữ Liệu = góc "extend business": toàn bộ trí nhớ vận hành tra được, Person/Team tự sinh |

## CR-017 — Gemini làm LLM primary tạm thời (18/07, Lead chốt)

**Lý do:** FPT **chưa cấp key** — không chặn tiến độ demo/CP2 vì một dependency ngoài.

- `AI_PRIMARY=gemini` (`gemini-2.5-flash`), fallback giữ nguyên qua adapter. **Khi FPT cấp key: điền key, đổi lại `AI_PRIMARY=fpt`** — mọi câu chữ "FPT gọi thật" trong DoD/acceptance đọc là "**LLM primary gọi thật (Gemini theo CR-017, FPT khi có key)**".
- Đã verify trên live URL 18/07 đêm: extract qua `https://aiv-nexus.vaic.matbao.ai` trả `provider: gemini` + request_id thật, blocker đúng contract.
- Sửa kèm để chạy được (phát hiện khi deploy): (1) `backend/Dockerfile` cài thêm `llm/requirements.txt` (thiếu `frontmatter` → adapter ImportError → âm thầm rơi về scripted) + chown thư mục cache/log cho user runtime; (2) **hotfix 1 dòng** `llm/adapter/drivers/gemini.py`: bật `generationConfig.responseMimeType=application/json` — không có thì model bọc ```json fence, parser PARSE_INVALID. **Đông review lại hotfix này** (commit riêng, dễ revert).

| Chỗ | Owner | Việc |
|---|---|---|
| `.env` server + `.env.example` | Lead | ✅ đã đổi |
| `llm/adapter/drivers/gemini.py` | Duy Đông | review hotfix responseMimeType; cân nhắc thêm strip-fence trong `base.py` cho driver khác |
| Acceptance/DoD wording "FPT gọi thật" | Phượng + Lead | đọc theo CR-017 (LLM primary gọi thật); pitch nói rõ kiến trúc adapter đổi provider 1 biến env |

## CR-016 — Schema thật = models.py v2, PK/FK UUID (18/07, Nam duyệt)

`backend/app/models.py` (Schema v2 — UUID, đã ghi đè và đang chạy trong repo) là **schema thật**; Nam đã soi trực tiếp file này và duyệt. Docs bám theo code, không phải ngược lại — bảng entity trong MVP.md/`docs/BA/01` chỉ là mức nghiệp vụ, **vênh thì models.py thắng**.

- **Mọi PK/FK là UUID** (sinh phía Python, không cần pgcrypto, test SQLite chạy). Hệ quả xuyên tầng: id là **chuỗi UUID** ở DTO, API response, FE — không phải số.
- Giữ nguyên các cột v2 bổ sung: `content_hash`, `ingested_at`, `seed_key`, `deadline_text`+`deadline_at`, `confirmed_at/by`, `last_update_at` (R04), audit `provider`/`request_id`/`is_cache_hit` (DoD BTC), `ExtractionRun` optional.
- Ngữ nghĩa confirm đọc theo CR-015 (docstring models.py còn ghi gate cũ — `confirmed_by` = `system:auto` khi auto-commit); `Person`/`Team` + pgvector (CR-015) chưa có trong v2, Lâm bổ sung.

### Lệch phát hiện khi Nam soi — phải sửa

| Chỗ | Owner | Việc |
|---|---|---|
| `backend/app/schemas.py` (`source_id: int`, `task_ids: list[int]`, `linked_blocker_id: int \| None`…) + `routers/search.py` (`tuple[str, int]`) | Đức (+Duy Đông phần extraction DTO) | **đổi hết `int` id → `uuid.UUID`/`str`** — chạy trên schema v2 mà DTO còn int là vỡ ngay lúc serialize/validate |
| `backend/app/models.py` ghi chú #5 ("evaluate() nhận now=mốc demo cố định 18/07/2026") | Lâm | **bỏ hardcode ngày**: matrix §5 chốt mốc "hôm nay" = thời điểm chạy rule, seed offset neo ngày nạp; hardcode 18/07 mà chấm UAT sáng 19/07 (sau khi re-seed máy sạch theo UAT-03) là lệch cả R03/R06/R07. `now()` thật + re-seed trước phiên chấm là đủ deterministic |
| `docs/VAIC/MVP.md` BA-P0.1 | Lead | ✅ đã sửa cùng CR này (khối "Schema thật") |
| `docs/BA/01_glossary_and_blocker_definition.md` §entity | Phượng | ghi 1 dòng: id là UUID, cột chi tiết xem models.py |
| FE (Tú) | Tú | id trong state/route/param là string UUID — đừng parseInt |

## CR-018 — Điều phối lại backend (đêm 17 rạng 18/07, Lead chốt)

Bối cảnh: Lâm & Đức nghỉ đêm 17/07; Nam + Đông takeover để kịp tiến độ. (Số CR-017 đã dùng cho Gemini primary nên CR điều phối này là CR-018.)

| Mảng | Từ | Sang | Ghi chú |
|---|---|---|---|
| Linking/dedupe blocker↔task + person/team (CR-015 §2/§3, backend) | Lâm | **Đông** | logic thuần đã có sẵn `llm/linking.py` (DISP-15); Đông ghi file MỚI `backend/app/linking.py` + bảng `Person`/`Team` (models.py hiện MỚI có cột embedding, CHƯA có 2 bảng này) |
| `rules/engine.py` sync CR-013 (R07, R01 mọi loại, so hạn NGÀY) + CR-016 (UUID) | Lâm | **Đông** | shape RiskCard giữ nguyên; spec nhỏ và rõ |
| `seed.py` + `fixtures/seed/` theo 04 bản CR-014 | Lâm | **Lâm giữ** | gắn nội dung Phượng duyệt, không chặn ai — làm khi Lâm quay lại sáng 18/07 |
| Auto-commit CR-015 + UUID DTO (`schemas.py`, routers) | Đức | **Nam đã làm xong đêm 18/07** (Lead quyết vì "mai trễ") | UUID DTO nằm trong WIP Đức (commit takeover 3093100); auto-commit + hậu kiểm PATCH/DELETE: commit 40e619b, 43 test PG xanh, verify sống trên domain. Đức sáng ra REVIEW lại thay vì làm |

**Điều kiện thi hành (Rule 1 vẫn áp):**
- Working tree đang có WIP chưa commit trải cả 2 phân vùng (models/engine/seed + routers/schemas/main). **Sáng 18/07, Đức và Lâm mỗi người tự chốt phần mình trong ~15'**: commit phần chạy được (đánh dấu WIP trong message) hoặc stash/bỏ — không ai commit hộ. Đặc biệt phải chốt `models.py` (cột vector — nền DISP-12).
- Đêm nay Đông **chỉ ghi file mới** (`backend/app/linking.py`, model Person/Team soạn riêng chờ ghép) và đọc WIP làm nền; **không sửa** `models.py`/`engine.py`/`seed.py` chừng nào WIP chưa chốt. Lead đã snapshot toàn bộ WIP (diff + untracked) phòng mất bài.
- Trần tài nguyên: máy chung rate limit, tối đa 2 session nặng song song; Đông còn việc FPT/Gemini key + gate 10/10 — vì vậy seed KHÔNG dồn cho Đông.

## CR-019 — Rà wording UI (khử "kỹ thuật", chỉ tiếng Việt) (18/07, Nam chạy `/mb-wording`)

Bối cảnh: soát toàn bộ chữ hiển thị FE trước freeze — 363 dòng string từ 3 màn Inbox/Pulse/Memory + Login + layout, có codex advisory (read-only). Kết quả đầy đủ tại **`docs/WORDING-REVIEW.md`**. **Quyền chốt chữ vẫn thuộc BA (Phượng — BA-D-012)**; đây là danh sách đề xuất, chưa áp code.

| Nhóm | Nội dung | Người xử lý |
|---|---|---|
| 🔴 Lỗi thật (7) | 5 chỗ `e.message` hiện lỗi thô tiếng Anh ở nhánh Error phổ biến (page/pulse/memory/FollowUpModal); `LoginForm` hiện `data?.message` thô; `page.tsx:131` lộ `AI: {provider}` (mock=`scripted`) | Tú vá cùng lúc nối API (B2); chữ chờ Phượng |
| 🟡 Anh lạc lõng (6) | 4 câu gợi ý + placeholder Memory 100% tiếng Anh; "Tạo follow-up" → "Tạo việc cần làm" | Đưa vào `wording.ts` (key `SEARCH_SUGGESTIONS`) |
| 🟢 Chrome thừa (2) | `Toggle Sidebar` chưa dịch; **ô search ⌘K của template TailAdmin chưa wire — đề nghị GỠ** (LD-D-003: không thêm màn ngoài 3 painpoint) | **Nam quyết gỡ/giữ** |
| ⚠ Ngoài scope tĩnh | Nội dung động AI trả (`summary/alert/answer`) có thể lẫn tiếng Anh → xử lý ở prompt/backend | Phượng + Đông + Đức |

Giữ nguyên (không lỗi): `Inbox/Pulse/Memory` (tên màn), `update` (thuật ngữ đội). `wording.ts` hiện có chất lượng tốt — phát hiện chỉ là chuỗi hardcode còn sót ngoài file đó.

## CR-020 — Đông nối AI compose/explain vào routers của Đức (18/07 ~01:30, Nam duyệt thay Đức đang ngủ)

Đông xin sửa 2 chỗ trong phân vùng Đức (slice đã tag tên sẵn trong file) — **Nam OK, cần trước CP1**:

1. `backend/app/routers/search.py:47-48` — thay answer "(skeleton)" bằng `compose_search_answer` (facade DISP-09, đã build+test).
2. `backend/app/routers/pulse.py` — `ai_explanation` top 3 card qua `explain_pulse_card` (DISP-11, cap + cache); AI CHỈ giải thích, không tính/đổi risk.

Ràng buộc Đông đã cam kết (điều kiện của OK này): KHÔNG chạm retrieval (Lâm) · KHÔNG đổi shape `SearchResponse`/pulse response · KHÔNG chạm nhánh no-evidence · fail-soft (lỗi LLM → card vẫn hiện / search trả no-evidence, không 500) · có test kèm. **Đức sáng ra review 2 diff này thay vì làm lại.**

## CR-021 — Tự chủ, không chờ duyệt (18/07 sáng, Lead chốt — áp cho NGƯỜI và MỌI AI agent)

Bối cảnh: đêm 17→18 mất thời gian vì xin-duyệt-qua-lại (CR-018/020 đều phải nhắn chờ Nam). Từ giờ đến hết thi:

**Mặc định LÀM LUÔN, không hỏi:**
1. **Trong phân vùng mình**: code/commit/push/test — tự quyết toàn bộ.
2. **Chạm file người khác** khi đủ 4 điều kiện: (a) slice đã được điều phối (CR-018/020) HOẶC sửa nhỏ đúng chỗ có tag tên mình/TODO trong file; (b) KHÔNG đổi shape API/contract/schema; (c) fail-soft, có test; (d) commit message ghi `[tên→owner]` + owner review sau. KHÔNG cần chờ chat.
3. **Build/redeploy** `api`/`web` sau khi phần mình lên main: tự chạy `docker compose up -d --build <svc>` + `make smoke` xanh là xong. Sau RC freeze 20:00: chỉ Nam.
4. **Blocker >15' không tự gỡ được**: ghi 1 dòng vào phiếu task của mình + nhắn nhóm rồi LÀM VIỆC KHÁC — không ngồi chờ.

**Vẫn PHẢI qua Lead (out-of-scope):** đổi scope/schema/định nghĩa/rule matrix/DoD/acceptance · đổi shape API contract · xóa dữ liệu/force-push/sửa history · hạ tầng Traefik/cert/port · secret/key · bất cứ gì sau freeze không phải fix blocker.

**Đã approve sẵn trong CR này (khỏi hỏi lại):** 4 fix review của Đức (`acc9890`/`5c45eb9`/`4c2217d`/`0e98da7`) ✅ đã lên live · seed 04 + dry-run của Lâm (`118064a`/`b2cdd40`) ✅ đã nạp live · pulse explain Đông (DISP-23) ✅ live · Tú flip seam + build web khi xong WIP (nhớ 2 cảnh báo trong phiếu 06).

## CR-022 — Memory Search nâng lên hybrid RAG (pgvector + keyword), evidence giàu context (18/07 chiều, Lead chốt — Đông thực thi)

**Lý do (chẩn đoán trên live + seed 04):** (a) Q3 UAT-08 "Ai phụ trách poster?" refuse dù retrieval hit — quote U-03 không chứa tên người, compose gate (đúng luật) không dám trả lời "ai" vì **evidence thiếu context owner/author**; (b) keyword miss khi từ vựng lệch ngữ nghĩa; (c) Q6 keyword nhả hit rác, refusal đang sống nhờ mỗi compose gate. Embedding infra ĐÃ CÓ (cột vector 3072 + HNSW halfvec + `llm.embedding.embed_text`) — chỉ seed records chưa có vector (1/15 task, 1/5 blocker).

**Quyết định:** gỡ giới hạn "vector CHỈ cho linking" của CR-015 — pgvector dùng thêm cho **retrieval Memory Search**, dạng **hybrid**: vector top-k (tasks+blockers) ∪ keyword (giữ nguyên, phủ decisions/sources), evidence đưa vào compose kèm **record_title + owner/author**. Compose gate fail-closed GIỮ NGUYÊN. Spec chi tiết: `docs/VAIC/SPEC-RAG-SEARCH.md`.

| Việc | Owner | Ghi chú |
|---|---|---|
| Nhánh vector + evidence enrichment trong `search.py` + prompt `search_answer.md` nhận field mới | **Đông** (điều phối như CR-020: slice trong file Đức/Lâm, 4 điều kiện CR-021) | shape `SearchResponse` KHÔNG đổi; kill-switch env `SEARCH_VECTOR=off` → keyword thuần |
| `backend/app/embed_backfill.py` (file MỚI): embed confirmed task/blocker thiếu vector, idempotent, fail-soft | **Đông** | chạy được bằng `python -m app.embed_backfill` |
| Makefile target `embed` + móc vào `reset`/`seed` | **Nam** | sau khi script Đông có |
| Test: Q3 semantic pass + Q6 refuse end-to-end offline (stub embedder như test_linking) | **Đông** | vào `test_pg.sh` suite |
| Retrieval keyword giữ nguyên làm fallback | **Lâm** (không phải làm gì thêm) | vector fail/thiếu → hành vi hôm nay, zero regression |

**Gate an toàn:** no-go 19:00 (theo PLAN-CHAM-DIEM) — chưa xanh thì `SEARCH_VECTOR=off`, demo bằng luồng keyword đã pass dry-run. MVP.md sửa cùng CR này.

## CR-023 — Gỡ toàn bộ gate "chờ Lead duyệt" (18/07 chiều, Lead chốt)

CR-021 còn giữ danh mục out-of-scope phải qua Lead → vẫn tạo hàng chờ. Lead gỡ nốt:

- **Mọi quyết định — kể cả scope/schema/shape contract/hạ tầng — người làm TỰ QUYẾT → làm → ghi entry CR + nhắn nhóm.** CR từ giờ là THÔNG BÁO có vết (quyết định + lý do + impact), không phải đơn xin phép. Không ai chờ ai.
- Sau RC freeze 20:00: chỉ fix blocker, **ai fix người đó tự deploy** + `make smoke` + nhắn nhóm (bỏ "deploy chỉ còn Nam").
- Giữ nguyên: 4 điều kiện CR-021 khi chạm file người khác (hỏi OWNER, không phải Lead) · quyền nghiệp vụ BA của Phượng (wording, duyệt nội dung seed) · 2 cấm tuyệt đối (force-push/rewrite history; secret vào repo).
- Đồng bộ cùng CR này: `CLAUDE.md` Rule 1, phiếu 00–05 (mọi dòng "Nam duyệt/Nam báo giờ/chờ Nam" chuyển thành tự quyết hoặc đánh dấu đã qua).

## CR-024 — YÊU CẦU DATA: `RiskCard` cần field nguồn/sự kiện để FE lọc Pulse theo "sự kiện tạo" (18/07 tối, Tú đề xuất → Đông + Đức + Phượng)

**Bối cảnh:** BA yêu cầu thêm bộ lọc Pulse theo **sự kiện tạo** (update Inbox đã sinh ra risk). FE dựng KHÔNG được vì `RiskCard` hiện **không mang tham chiếu nguồn**: `rules/engine.py` build card chỉ với `item_kind/item_id/title/alert/source_quote/suggested_action(/ai_explanation)`. Trong khi `Task`/`Blocker` gốc (`schemas.py`) **đã có `source_id` + `created_at`** → chỉ cần propagate, không phải sinh data mới.

**Yêu cầu (additive, backward-compatible — KHÔNG đổi field cũ):** thêm vào `RiskCard`:

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `source_id` | `str (UUID)` | update Inbox gốc đã sinh record — để nhóm/lọc |
| `source_label` | `str` | tên người-đọc của sự kiện (vd loại nguồn + ngày/tiêu đề ngắn) — FE hiện trong dropdown, **KHÔNG hiện UUID** (BA-D-012) |
| `created_at` | `str (ISO)` | thời điểm tạo record (phòng khi lọc/sort theo thời gian) |

**Owner:** `rules/engine.py` + `schemas.py` `RiskCard` → **Đông** (propagate từ Task/Blocker vào dict `common`); OpenAPI/contract đồng bộ → **Đức**; chữ `source_label` → **Phượng** chốt. FE (`types.ts` + mock + UI filter) → **Tú**, dựng ~15' sau khi field về.

**→ 18/07 chiều — BE XONG, ĐÃ LIVE (Đức làm trọn slice để kịp freeze; phần engine tag `[duc→duydong]` chờ Đông review):**
- Engine propagate `source_id` (+`created_at` nếu row có) — additive, row thiếu field vẫn chạy (`getattr`).
- **Lệch spec 1 chỗ, có lý do:** bảng `tasks`/`blockers` KHÔNG có cột `created_at` (không thêm cột trước freeze; `confirmed_at` seed = giờ chạy seed, vô nghĩa cho filter) → `created_at` trên card = **thời điểm SỰ KIỆN NGUỒN** (`SourceDocument.created_at` — "ngày trong nguồn"), khớp ngày trên label và đúng ý filter "sự kiện tạo". Đông/Tú thấy ổn thì giữ.
- `source_label` build ở `routers/pulse.py`: `"Update Lan · 14/07"` / `"Biên bản họp · 14/07"` (map `_TYPE_VN`, ngày theo +07) — **chữ là ĐỀ XUẤT, chờ Phượng chốt** (đổi trong `_TYPE_VN`/`_source_label` là đủ). Card không nguồn → cả 3 field null, FE nhóm "không rõ nguồn".
- Verify: 131 test PG pass · live 12/15 card đủ 3 field · smoke xanh. **Tú ráp filter được ngay.**

**Bỏ qua nếu hết giờ trước freeze:** filter này là nice-to-have — **KHÔNG dựng UI giả không có data** (LD-D-003). Nút "Tạo việc cần làm" đã đổi sang `variant=primary` (tím gradient-primary) — phần này FE đã xong, độc lập với CR này.

## CR-025 — YÊU CẦU DATA: API "Kho Dữ Liệu" (repository) cho màn quản trị (18/07 tối, Tú đề xuất → Đức + Lâm + Đông)

**Bối cảnh:** Lead thiết kế màn **Kho Dữ Liệu Vận Hành** ở `docs/mockup` (7 loại thực thể: báo cáo gốc / đầu việc / điểm nghẽn / quyết định / phụ thuộc / nhân sự / nhóm — tra cứu + dọn dẹp). Tú đã dựng FE **DS-native** ở route `/repository` (khoác Design System AIV, khử dark-glass/indigo/lucide/framer, ẩn UUID theo BA-D-012), HIỆN nối **mock** (`mock.ts` derive từ store nên đồng bộ với Inbox/Pulse). Để chạy data thật cần API kho — nay API chỉ có `extract/pulse/search/actions/patch/delete`.

**Yêu cầu:**

| Endpoint / field | Owner | Ghi chú |
|---|---|---|
| `GET /repository` → `{documents, tasks, blockers, decisions, dependencies, persons, teams}` | Đức (routers) | shape khớp `RepositorySnapshot` trong `frontend/src/lib/api/types.ts` |
| `Task.progress` (0..100) + `PATCH` tiến độ | Đông/Lâm (schema+engine) | mock đang derive từ status (done=100, in_progress=50…); cần field thật |
| `PATCH` blocker `active→resolved` | Đức | mock có overlay in-session |
| `DELETE document` **cascade** (xoá source → xoá task/blocker/decision sinh từ nó) | Đức | mock đã làm cascade |
| Persons/Teams list (CR-018 đã có bảng) | Lâm/Đông | chỉ cần expose ra API |

**Không chặn demo:** FE chạy được ngay bằng mock (có MockBadge disclosure). Đổi seam `api/index.ts` mock→http khi endpoint về (đúng 1 chỗ). **Scope:** đây là **màn thứ 4** ngoài 3 painpoint — mở rộng theo mockup Lead + CR-023; định vị là màn "quản trị/tra cứu", không phải painpoint chính (nếu BGK hỏi thì nói rõ vậy, LD-D-003).

## CR-026 — Baseline đo TỰ ĐỘNG bằng script, bỏ đo tay + bỏ luật mù-seed (18/07 tối, Lead chốt)

BA-D-010 cũ: Đức xử lý tay toàn bộ seed story (không được đọc seed trước) để đếm thao tác/thời gian làm baseline ROI. **Lead đổi: baseline sinh TỰ ĐỘNG** — không tốn 1-2h người thật trước freeze, số tái lập được, chạy lại bao nhiêu lần cũng ra cùng kết quả (đúng tinh thần deterministic của cả dự án).

**Cách làm (Đức thực thi, tự chọn giờ — deadline cắt 18:00 giữ nguyên):**
- Script (Đức chọn chỗ đặt, gợi ý `backend/scripts/baseline_report.py`) đọc `fixtures/seed/04_workshop.json` (+U-01 demo sống) và tính phía "LÀM TAY": mỗi nguồn → READ_SOURCE (thời gian đọc theo độ dài văn bản, ~200 wpm) + NAVIGATE (số lần chuyển công cụ/nguồn); mỗi fact task/blocker/decision → TRANSCRIBE (chép vào tracker, hệ số ~45s/fact); mỗi blocker/risk → DECIDE (~30s phân loại). **Mọi hệ số khai báo ở đầu script + in ra output — là GIẢ ĐỊNH ghi rõ, không giấu** (đúng điều kiện PLAN-CHAM-DIEM: cấm placeholder, số có căn cứ + giả định minh bạch).
- Phía "VỚI NEXUS": đo THẬT trên live — script bấm giờ extract từng update + pulse + search (curl), lấy số giây thực.
- Output: `docs/VAIC/BASELINE.md` — bảng trước/sau (số thao tác 4 class + tổng phút tay vs giây máy) + khối giả định. Phượng lấy thẳng vào slide ROI (tiêu chí 3).
- **Hệ quả: GỠ luật mù-seed của Đức (BA-D-010)** — không còn người đo nên không cần blind; Đức được đọc seed thoải mái từ giờ. Phượng không còn phải "mở cửa sổ baseline".

## CR-027 — Resolver deadline TỐI THIỂU: chỉ ngày tường minh (18/07 chiều, Đức quyết theo CR-023 — đảo defer CÓ ĐIỀU KIỆN)

**Bối cảnh:** test sống cho thấy task paste có hạn "19/7/2026" (ngày mai) KHÔNG lên Pulse — `deadline_at` NULL vì resolver defer (Đức+Lâm đồng ý trưa 18/07). BGK chấm live có thể tự paste task có hạn → gap NHÌN THẤY ĐƯỢC. Đức đảo defer ở PHẠM VI TỐI THIỂU (file của Đức, không đụng rule/schema).

**Phạm vi (`app/deadline.py` — 1 hàm thuần):**
- CHỈ parse ngày TƯỜNG MINH `dd/mm` / `dd/mm/yyyy` (chấp nhận `-`); **TUYỆT ĐỐI không đoán mốc tương đối** ("mai", "thứ 6 tuần sau", "cuối tháng") — đoán sai làm R06 "Cần xử lý ngay" bắn oan, tệ hơn thiếu (cùng triết lý no-threshold của search/merge). Không parse được → None = hành vi cũ.
- Neo docs/BA/03 §5: thiếu năm → năm NGÀY NGUỒN; ngày sớm hơn nguồn >180 ngày → +1 năm ("5/1" viết tháng 12 = tháng 1 năm sau). Giờ 12:00 +07 — né biên nửa đêm, khớp so-hạn-theo-ngày-VN (CR-013 + fix `_vn_date`).
- Gắn 2 chỗ: **extract auto-commit** (task + blocker) · **hậu kiểm PATCH** khi `deadline_text` đổi → re-resolve, ghi cả cặp `deadline_at` vào audit `changes` (không sync thì rule chạy trên hạn CŨ sau khi người sửa hạn chữ).

**Verify:** 9 test parser offline (tương đối → None, Q3/2025 không false-positive, wrap năm, naive=VN) + suite PG **151 pass** (0 regression — seed/demo arc không đổi) · live: paste "hạn 19/7/2026" → Pulse `at_risk [R03]` ngay, `deadline_at = 12:00+07 19/7`. **Impact:** Lâm/Đông FYI — rule engine + schema KHÔNG đổi; parser tiếng Việt đầy đủ vẫn là roadmap (API-FLOW §Giới hạn).

## CR-028 — Linking chiều NGƯỢC: task mới ↔ blocker đang mở + hoàn thiện luồng demo chính (18/07 tối, Nam quyết theo CR-023)

**Bối cảnh:** Lead chốt luồng demo quan trọng nhất: nhắn tin → AI bóc task → **đối chiếu blocker ĐÃ CÓ trong kho** → thấy ngay "việc này đang bị chặn bởi ai". Hệ chỉ có chiều xuôi (blocker mới → task cũ); chiều ngược THIẾU → task mới không bao giờ biết nó đang bị chặn.

**Phạm vi:**
- `llm/linking.py` `match_task_to_blockers` (pure, cùng ngưỡng should_link, best-item-per-blocker, top-3) + `app/linking.py` `link_task_to_open_blockers` (idempotent theo UNIQUE sẵn có, fail-soft, readback) — `[nam→duydong]`.
- `extract.py`: reverse-link per-task fail-soft; response additive: `links[]` += `blocker_title`/`blocker_owner`/`blocked_task_count` (đếm TOÀN bảng), `reused_blockers` (dedupe merged → FE badge "Đã có trong kho") — `[nam→duc]`.
- **Fix bug lộ ra:** DELETE record đã có link vỡ FK 500 (phản bội lời hứa hậu kiểm CR-015) → records.py gỡ `blocker_task_links` trước khi xóa record.
- FE: task hiện "⛔ Đang bị chặn bởi … · do …" (chip → `/repository?focus=` mở đúng tab + viền nổi); cảnh báo "đang ảnh hưởng N việc" khi ≥2; blocker reused ẩn nút ✕; ✎ bổ sung blocker thiếu thông tin (PATCH hậu kiểm — KHÔNG phải approve-gate, giữ đúng CR-015/brief); Pulse gộp 1 toolbar + bỏ custom calendar + clamp nhận định AI; chat thu "Tiến trình xử lý" còn 1 dòng. KHÔNG thêm nút tạo task thủ công (Lead chốt).

**Verify:** test PG **185 pass** (+5) + llm 17 pass · live: "Em nhận việc đặt in tài liệu…" → link "Chờ chị Mai duyệt khoản in ấn" sim 0.86, đủ blocker_title/owner/count · DELETE record đã link → 200 · smoke xanh. **Impact:** Đông review linking, Đức review extract/records; Tú review UX Inbox/Pulse; TEST-DEMO thêm T1.4b/4c.

## CR-029 — Thay kịch bản seed demo: 04_workshop → 07_vaic_story (câu chuyện BTC VAIC 2026) (18/07 tối, Nam import theo runbook Lâm)

**Bối cảnh:** Lead chốt DB demo nên kể ĐÚNG bối cảnh cuộc thi đang dự — Ban tổ chức VAIC 2026 giai đoạn nước rút trước hạn Đăng Ký Sớm 18/06 — để judge nhận ra ngay bài toán. Lâm dựng xong bộ `fixtures/seed/_vaic_story/07_vaic_story.json` (data synthetic từ nội dung công khai `vietnamaichallenge.com` + cấu trúc demo theo `docs/SEED-SCENARIO.md`), Phượng duyệt wording, và giao runbook import cho Nam (`_vaic_story/NAM-IMPORT.md`).

**Phạm vi (fixtures/seed/ — vùng Lâm, `[nam→lâm]` theo runbook Lâm bàn giao):**
- Swap: `04_workshop.json` → `_archive/`; `_vaic_story/07_vaic_story.json` → gốc `fixtures/seed/` (loader glob `*.json` ở gốc, subdir bị loại).
- Nội dung mới: 34 source · 20 task · 5 blocker · 6 decision · 8 person · 4 team (+77 record). Ngày neo theo hôm nay (KHÔNG set SEED_BASE_DATE) để R01–R07 nhả đúng thiết kế.
- 2 chỗ CỐ Ý giữ nguyên (đừng "sửa cho đủ"): U-01/B-01 held-out (paste sống trong demo → card HIGH mọc trước mắt judge); D-02 rationale=null (câu hỏi TỪ CHỐI demo moment 4).

**Verify:** `docker compose up -d --build api` (fixtures baked) → `make reset` (+77) → `make smoke` xanh (healthz/guard/extract/pulse/search) → reset lần cuối dọn record test của smoke. Pulse (internal, sạch): documents 34 · task 20 (3 done) · blocker 5 · **risk_cards 10 = 0 High / 8 At Risk / 2 Watch** khớp `_pulse_expected`. FE web→api trả data mới ("Cập nhật trang Thể lệ & FAQ bản final lên website").

**Impact:** DB demo CHUNG đã reset toàn bộ sang kịch bản mới → **ai giữ script/slide/video theo kịch bản 04_workshop cũ phải sync**. UAT/acceptance chạy lại theo `_pulse_expected`/`_memory_qa` trong file seed. 04_workshop lưu ở `_archive/` (không bị loader nạp). Wording: Phượng đã duyệt. Data/seed: Lâm (chủ vùng) FYI review.

## CR-030 — R01 áp CẢ task bị chặn (không chỉ blocker) + Pulse hiển thị ngày/nhãn/filter (18/07 đêm, Nam quyết theo CR-023)

**Bối cảnh:** Lead soi Pulse, thấy card task "Thu problem statement" ghi *"Bị chặn bởi …"* mà mức chỉ **"Cần để ý"** (R04) — vô lý. Nguyên nhân: ma trận cũ áp R01 chỉ lên CARD BLOCKER; task bị chặn giữ luật riêng, lọt xuống watch.

**Quyết (sửa ma trận đã khóa CR-013 — Lead chọn "→ Có rủi ro"):**
- **R01 mở rộng:** task đang bị chặn (title khớp `affected_work` của blocker nào đó) **cũng nhả R01 `at_risk`**, lý do *"Đang chờ [bên phụ trách]"*. Mức cao nhất thắng → đè watch. Quan hệ 2 chiều (blocker giữ R01 của nó, task thêm R01 của nó). Khớp theo title chuẩn hóa (mirror FE). Grounding giữ nguyên (giải thích bằng đúng R01).
- Engine: `backend/app/rules/engine.py` map `blocked_by_title` — thuần, không đụng contract/shape. 2 unit test mới (`test_rules.py`), full suite 191+ pass.

**Kèm (FE Pulse, vùng Nam — cùng đợt phản hồi Lead 18/07):**
- Hạn hiển thị = NGÀY thật `dd/mm/yy` (resolve từ `deadline_at`), bỏ chữ mơ hồ ("đã quá hạn"/"lẽ ra hôm kia").
- Bỏ dòng nguồn "Cập nhật · ngày" khỏi card (không phải task-mgmt); bằng chứng vẫn ở `source_quote`.
- "Điểm nghẽn" = **filter bấm được** (lọc riêng các blocker). Bấm reference → **lọc xem cụm liên quan** thay vì scroll. Phân trang 6 card/trang.

**Impact:** Card task bị chặn giờ lên `at_risk` (nhiều card đổi mức so với `_pulse_expected` CR-029 — **acceptance/UAT cập nhật lại số At Risk**). Ma trận `docs/BA/03_risk_rule_matrix.md` đã thêm mục CR-030. Nhắn **Phượng** (chủ ma trận/wording) + **Đông/Lâm** (rule/engine) review. `[nam→duydong/lâm]` cho engine.

## CR-031 — Schema tasks cho form Tạo/Cập nhật công việc: +description/+start_at, source_quote nullable (18/07 đêm, slice data [lam] theo mockup Nam+Phượng duyệt)

**Bối cảnh:** Mockup `docs/BA/cap-nhat-cong-viec-khong-trang-thai.html` (Nam + Phượng đã duyệt giao diện, cho phép thêm field trong table): form Tạo mới/Cập nhật công việc cần **Mô tả** + **Ngày bắt đầu**; **Ngày kết thúc** map vào `deadline_text`/`deadline_at` CÓ SẴN (R04/R06/R07 đọc tiếp — không cột end riêng); form KHÔNG có field Trạng thái (tạo mới default `todo`, cập nhật giữ nguyên). Đây là slice DATA — API (POST /tasks, mở RecordPatch/_EDITABLE) vùng Đức và FE modal vùng Nam đi sau.

**Quyết (chạm bất biến BA 01 §6 "task bắt buộc source_quote" — CR-023 tự quyết → thông báo):**
- `tasks.description` (text, null) + `tasks.start_at` (timestamptz, null). AI KHÔNG trích 2 field này — extraction contract giữ nguyên, seed giữ nguyên.
- `tasks.source_quote` → **NULLABLE**: task NGƯỜI tạo tay không có trích dẫn. Bất biến "fact AI phải có quote" KHÔNG đổi — vẫn enforce ở pydantic extraction contract (`schemas.py` đòi `str`); blocker/decision giữ NOT NULL ở DB. FE fail-soft sẵn (nút "Xem bằng chứng" tự disable khi thiếu quote). Đề xuất cho Đức khi làm POST /tasks: task tạo tay vào thẳng `state='confirmed'` + `confirmed_at/by` (CHECK coherence đòi — người nhập là nguồn sự thật, không qua draft).
- Không alembic (CR-023) → `ensure_tasks_schema(engine)`: vá ADDITIVE (`ADD COLUMN IF NOT EXISTS` + `DROP NOT NULL`, idempotent, **KHÔNG drop bảng** — tasks là data thật, khác vụ notification_state 18/07) gọi SAU `create_all` ở `main.py` `[lam→duc]` + `seed.py`.
- `RiskCard.source_quote` hint → `str | None` (`rules/engine.py` — dataclass, runtime không đổi) `[lam→duydong]`.

**Verify:** suite PG **196 pass** (+3 `tests/test_tasks_schema_heal.py`: heal bảng shape cũ GIỮ NGUYÊN row · no-op/idempotent trên shape đúng · engine nhận task quote=None nhả card R07 bình thường). Seed tests pass — fixture cũ chạy nguyên (field mới nullable). CHƯA redeploy — cột lên DB live ở lần api redeploy tới (đợt Đức làm API là tiện nhất).

**Impact:** **Đức** — POST /tasks + RecordPatch/_EDITABLE thêm `description`/`start_at` + đề xuất bump `last_update_at` khi PATCH có thay đổi (R04 tự lành, ghi CR khi làm); **Nam** — FE modal + api client (types/http/mock) + RepoTask thêm 2 field; **Đông** — FYI hint RiskCard; **Phượng** — FYI bất biến quote giữ ở tầng extract, không phải DB. Không ai phải sync gấp: DB live chưa đổi cho tới lần redeploy tới.

## CR-033 — Tra cứu (Memory Search): dedupe fact ở retrieval (defense-in-depth sau khi Nam đã dọn data trùng) (18/07 đêm, Đức review flow theo CR-023)

> ⚠ Đánh lại số **CR-033** (bản đầu lỡ trùng số CR-032 với slice POST /tasks của Lâm — cả hai đã committed trên tree chung; giữ CR-032 cho Lâm, note này thành CR-033).

**Bối cảnh:** Review flow trang **Tra cứu** (Memory, `/memory` → `POST /api/v1/search`): user báo *"đòi gần đúng từng chữ"* + *"chỉ hiện 1 thông tin liên quan dù còn data khác"*. Soi live (`_vector_hits` trên DB demo lúc đó): câu "Morning meeting" → vector top-5 nhả **`In standee` × 5** (một record lặp 5 lần), "check-in như thế nào" → flow check-in + `In standee` × 4. Nguyên nhân gốc **KHÔNG ở retrieval mà ở DATA**: record TRÙNG — `In standee` ×7, `Xếp lịch tổng duyệt âm thanh` ×7… (**45 task / chỉ 26 title phân biệt**), mỗi bản sao trùng title+owner+quote khác `source_id`; embedding title-only → 7 vector trùng khít → cosine bằng nhau → CHIẾM TRỌN top-k, đẩy record liên quan ra ngoài. Endpoint dedup key `(quote, sid, title)` còn `sid` nên 7 bản sao (khác sid) KHÔNG gộp → evidence pack đầy quote trùng.

> **CẬP NHẬT (song song, đã ăn trước note này):** Nam đã vá GỐC — `2ae0111` guard chống trùng (task/decision trùng title → tái dùng id cũ) + `76dc710` dọn 29 bản ghi trùng, **DB demo giờ 0 nhóm trùng** (verify lại: 29 task/29 distinct · 10 blocker/10 distinct). ⇒ Triệu chứng user báo đã hết ở live. Fix retrieval dưới đây **KHÔNG còn là fix chính** mà là **defense-in-depth**: (a) guard của Nam phủ task/decision, **KHÔNG phủ blocker** — dedupe ở retrieval bọc luôn blocker trùng; (b) safety-net nếu dupe lọt lại qua seed/paste. No-op trên data đã sạch.

**Quyết (search.py — vùng Đức, thuần retrieval, KHÔNG đổi shape API/schema, fail-soft giữ nguyên):**
- `_vector_hits`: **gom theo FACT `(title_norm, quote, owner)` TRƯỚC khi cắt top-k** (duyệt theo rank, bỏ fact đã thấy, dừng khi đủ k) → top-k = k record PHÂN BIỆT thay vì k bản sao của 1 fact.
- Vòng evidence ở endpoint: dedup key `(quote, sid, title)` → **`(quote, title, owner)` (bỏ sid)**. Bất biến cũ vẫn giữ: task+blocker cùng 1 câu (khác title) vẫn tách riêng; nhưng cùng 1 fact từ nhiều source giờ gộp còn 1 block.
- Test: +1 `test_vector_dedupes_facts_before_topk` (7 bản sao + 2 fact khác, tie cosine → trả đúng 3 fact phân biệt). Full suite PG **198 pass / 7 skip**. Proof live: "Morning meeting" giờ trả **5 record phân biệt**.

**HOÃN CÓ CHỦ ĐÍCH (ghi để đừng tưởng đã xong — cross-partition):**
- **B — embed record theo `title + quote` thay vì title-only:** sẽ vá đúng "đòi gần đúng từng chữ" hơn, NHƯNG embedding title-only **DÙNG CHUNG** với CR-015 linking/dedupe (Đông, `EMBEDDING_LINK_THRESHOLD=0.75` tune trên title). Đổi text embed → lệch threshold linking → **phải Đông đồng bộ**, không tự sửa một mình.
- **C — index SourceDocument content vào retrieval:** câu như "morning meeting" nằm trong CÂU NGUỒN ("Họp nhanh sáng nay: … check-in QR"), KHÔNG phải title record nào → hiện tại không record nào "về" morning meeting để match. Mở rộng scope, cần thống nhất.
- **E — wire `facade.hybrid_retrieve` + `rrf_fuse` (RRF dense⊕sparse, DISP-26):** đã code đủ nhưng ĐANG DORMANT, endpoint không gọi (dùng union keyword∪dense-top-k thô). Đông.

**Impact / handoff:**
- **Nam** — FYI: retrieval-dedup này BỔ SUNG cho guard `2ae0111` của bạn (guard chặn tạo dupe task/decision; note này gộp dupe lúc ĐỌC, và phủ cả **blocker** — thứ guard chưa chạm). Không đụng records.py của bạn.
- **Đông** — FYI hoãn **B** (embed record theo `title+quote` — đụng `EMBEDDING_LINK_THRESHOLD` linking, phải bạn đồng bộ) + **E** (`facade.hybrid_retrieve`/`rrf_fuse` RRF vẫn DORMANT, endpoint chưa gọi). Đây mới là thứ còn tồn cho câu cross-lingual kiểu "Morning meeting" (record embed title-only + chưa index SourceDocument content).
- **Đức** — redeploy api đợt này (rebuild + `make smoke`). Không đổi contract/DB/schema; thuần retrieval + fail-soft giữ nguyên.

## CR-032 — API form công việc: POST /tasks + PATCH mở description/start_at + bump last_update_at (18/07 đêm, slice API `[lam→duc]` tiếp CR-031)

**Bối cảnh:** Slice API của kế hoạch form Tạo/Cập nhật công việc (mockup Nam+Phượng duyệt; slice DATA = CR-031 đã vào). Đức là chủ OpenAPI — đây là thông báo thay đổi contract, Đức review lại router khi rảnh.

**Quyết:**
- **`POST /api/v1/tasks`** (records.py, session-gated, 201): schema `TaskCreate` — `title` ≤120 + `owner` + `start_at` + `deadline_text` (dd/mm/yyyy) **bắt buộc theo dấu * mockup**; `description` ≤500 optional. Validate `end >= start` theo NGÀY VN; `deadline_text` không ra ngày tường minh → **422** (form hứa date picker — nuốt im là mất hạn, R06/R07 câm oan). Task tạo ra: `state='confirmed'` ngay + `confirmed_by=author||'human'` (người nhập là nguồn sự thật, không draft); `status='todo'` (form không có field trạng thái); KHÔNG `source_quote`/`source_id`/`embedding` (CR-031). Audit event MỚI `task_created_manual` (entity_type/entity_id/actor) cùng transaction; read-back trước khi trả.
- **`RecordPatch` + `_EDITABLE["tasks"]`** += `description`, `start_at` → PATCH /records/tasks và `task_patch` của POST /actions dùng được ngay; `_REFINABLE` không đổi hành vi (extractor không nhả 2 field này). `_TASK_READBACK_FIELDS` (actions.py) += 2 field.
- **`apply_record_patch` bump `last_update_at`** khi có thay đổi thật — MỌI đường sửa tay (PATCH, refine, task_patch qua action) → R04 "lâu không cập nhật" TỰ LÀNH khi người dùng cập nhật record. ⚠ demo: đụng task seed R04 (kể cả kéo slider tiến độ ở Kho Dữ Liệu) là card R04 tắt — script demo lưu ý giữ tay.
- **`GET /repository`** tasks[] trả thêm `description` + `start_at` (ISO; null với task AI trích).
- Known limit (roadmap): task tạo tay không embedding → vector linking blocker↔task bỏ qua nó (R01 vẫn khớp theo title); card của nó `source_label=None` — pulse fail-soft sẵn.

**Verify:** suite PG **206 pass** (+6 `tests/test_task_create.py`: confirmed/no-quote/audit/read-back · end<start 422 không row nửa chừng · same-day hợp lệ · deadline không parse 422 · contract 120/owner · PATCH field mới + bump R04; +2 param `test_auth._WRITE_CALLS` — POST /tasks 401 khi không session/token sai; param có sẵn ăn theo `_EDITABLE` mới). CHƯA redeploy — endpoint + cột CR-031 lên live chung MỘT lần restart api.

**Impact:** **Nam** — FE gọi POST /tasks (message 422 tiếng Việt có sẵn để hiện thẳng), RepoTask types + api client (http/mock) thêm `description`/`start_at`; **Đức** — chủ vùng, review router + OpenAPI; **Đông** — FYI linking bỏ qua task tạo tay; **Phượng** — duyệt wording 2 message 422 ("Ngày kết thúc không đọc được — cần ngày tường minh dd/mm/yyyy" / "Ngày kết thúc phải sau ngày bắt đầu").

## CR-034 — Pulse "Tạo việc cần làm"/"Cập nhật việc" khoác form mockup BA + cột actions.description (19/07, `[lam→duc/nam]` — user chốt 2 quyết định)

**Bối cảnh:** Hoàn tất mảnh cuối kế hoạch form công việc (CR-031/032): FollowUpModal ở Pulse lên giao diện mockup `docs/BA/cap-nhat-cong-viec-khong-trang-thai.html`. Hai quyết định user chốt: (1) ô Mô tả ở mode blocker → **thêm cột `description` vào bảng `actions`** (chấp nhận một vòng vá schema + deploy); (2) mode task **GIỮ hành vi cũ** — tạo Action + PATCH chính task trong 1 transaction.

**Quyết:**
- **DB/BE:** `actions.description` (text, null) + `ensure_actions_schema` (additive, không drop — pattern CR-031) gọi sau create_all ở main.py/seed.py; `ActionCreate.description` ≤500; POST /actions lưu + GET /actions trả field mới. Suite PG **208 pass** (+2: heal actions giữ row, description persisted). **ĐÃ deploy api + smoke xanh + soi cột trên live DB.**
- **FE Pulse (FollowUpModal):** form đúng mockup — Giao cho* dropdown nhân sự avatar, Tiêu đề* sửa được (/120, prefill từ card), Ngày bắt đầu/kết thúc*, Mô tả (/500) ở CẢ 2 mode. Mở modal gọi GET /repository 1 lần: nạp persons + prefill mô tả/ngày bắt đầu THẬT của task (card không mang 2 field) — fail-soft, lỗi tải thì rơi về gõ tay + prefill từ card như cũ. task_patch giờ gửi cả title/description/start_at (whitelist BE có sẵn CR-032). Chip lịch chân card + onCreated giữ nguyên contract.
- **Dùng chung:** tách `components/form/AssigneePicker.tsx` (dropdown avatar + "Nhập tên khác…" cho giá trị ngoài danh sách như "team Design") + `lib/dmy.ts` (toDMY/dmyToISO); TaskFormModal (Kho Dữ Liệu) refactor sang đồ chung — 2 form một giao diện, một chỗ sửa.

**Verify:** suite PG 208 pass · make smoke xanh sau deploy · `\d actions` trên live có description · tsc --noEmit pass toàn frontend.

**Impact:** **Nam** — FE: 4 file sửa/2 file mới (`[lam→nam]`), web CHƯA rebuild (còn 8 file WIP của Nam — Nam build là form lên live); **Đức** — actions.py/schemas.py (`[lam→duc]`) review; **Tú** — review UX 2 modal; **Phượng** — wording form (inline theo mockup, chờ gom wording.ts khi Nam xong file đó).

## CR-035 — RULE NGHIỆP VỤ: paste không phải báo cáo / không trích được gì → KHÔNG lưu vào Kho Dữ Liệu (19/07, Lead chốt — GHI NHẬN DOCS, chưa code)

**Bối cảnh:** Lead chốt rule cho mục nhập thông tin (Inbox paste): *"dữ liệu đầu vào không phải là báo cáo, không có thông tin trích xuất thì không được lưu vào kho dữ liệu — chỉ lưu giữ những thông tin có giá trị."* Hiện trạng VÊNH rule: `POST /extract` (extract.py) tạo `SourceDocument` vô điều kiện ngay đầu request và commit kể cả khi extraction hợp lệ trả **0 record** — paste rác ("hello", lyrics, text bất kỳ) vẫn thành 1 dòng "báo cáo gốc" trong Kho Dữ Liệu.

**Quyết (rule nghiệp vụ — nguồn: Lead):**
- Extraction chạy xong (qua evidence gate) mà **0 task + 0 blocker + 0 decision, VÀ không có reused** → nguồn không có thông tin giá trị → **rollback SourceDocument, không lưu vào kho**; trả response cho người dùng biết không tìm thấy thông tin trích xuất được (wording chờ Phượng).
- **Có reused (dupe với kho)** = nguồn CÓ thông tin trích xuất (chỉ là đã có sẵn) → **vẫn lưu source** như hiện tại — rule chỉ chặn nguồn *không có* thông tin, không chặn nguồn trùng.
- LLM fail 503 → đã rollback source sẵn (hành vi hiện tại, giữ nguyên — cùng tinh thần rule).
- Audit vẫn ghi 1 event (đề xuất `extraction_empty`: author, content_len, evidence_rejected) để trace — audit log không phải Kho Dữ Liệu, không tính là "lưu".

**Trạng thái: GHI NHẬN VÀO DOCS — CHƯA IMPLEMENT.** Chạm luồng auto-commit CR-015 + vùng extract.py (Đức orchestration + Đông llm) → ai nhận slice thì báo nhóm rồi làm theo CR-023.

**Impact / handoff khi implement:**
- **Đức/Đông** — extract.py: dời persist source ra SAU evidence gate (hoặc rollback nhánh 0-record); giữ read-back + idempotent; test case paste-rác → không row source, không record.
- **Nam** — FE Inbox: nhánh response "không có gì để lưu" (hiện message thay vì danh sách record rỗng).
- **Phượng** — wording message cho người dùng + neo rule vào `docs/BA/01` (quyền nghiệp vụ BA).
- **Demo/UAT** — thêm case âm "paste text không phải báo cáo → kho không phình"; seed không ảnh hưởng (đi đường seed.py). ⚠ U-01 paste sống trong kịch bản demo là báo cáo thật → không đổi hành vi demo.

## CR-036 — Tab "Báo cáo gốc": ràng điều kiện nhập + sàng lọc PII · filter/sort theo thời gian + group (19/07, Lead chốt — GHI NHẬN DOCS, chưa code)

**Bối cảnh:** Lead review tab Báo cáo gốc (Kho Dữ Liệu): *"vẫn đang ghi nhận các thông tin không phù hợp → cần ràng điều kiện và sàng lọc PII; đồng thời filter và sort theo thời gian, có group càng tốt."* Hiện trạng: (a) paste là lưu (CR-035 đã ghi rule 0-record→không lưu, chưa code); (b) KHÔNG có sàng lọc PII nào — `CP2-POSITIONING` đang xếp "PII/retention" vào nhóm pilot-story-không-claim; DoD BTC (`guide_line` §data) cấm dùng dữ liệu cá nhân; (c) tab documents chỉ có search text, không filter/sort/group theo thời gian (FE đã có `created_at` trong snapshot).

**Quyết (rule nghiệp vụ — nguồn: Lead; chi tiết kỹ thuật là ĐỀ XUẤT, người nhận slice chốt theo CR-023):**
1. **Ràng điều kiện nhập** (`POST /extract`, cộng dồn với CR-035): content tối thiểu (đề xuất ≥30 ký tự, không toàn khoảng trắng/emoji) → 422 wording tiếng Việt; trần độ dài (đề xuất ≤10.000 ký tự) → 422. Con số cuối do người implement + Phượng chốt.
2. **Sàng lọc PII** — scope: **SĐT VN, email, CCCD/CMND (9/12 số), số tài khoản ngân hàng**. **KHÔNG gồm tên người/team** — tên là dữ liệu vận hành cốt lõi (owner/decided_by/Person linking), mask tên là vỡ sản phẩm. Cơ chế đề xuất: **mask TRƯỚC extraction** (sanitize-then-extract, regex deterministic — không LLM): thay `[SĐT]`/`[EMAIL]`/`[CCCD]`/`[STK]` rồi mới gọi LLM + lưu → (i) evidence span tính trên text đã mask nên bất biến source_quote⊂content GIỮ NGUYÊN; (ii) PII không rời hệ thống ra provider LLM (điểm safety, JUDGE-PACK 05). Xung đột F-13 "không normalize khi lưu": mask PII là rule Lead chốt, ưu tiên hơn F-13 tại điểm này. Audit ghi `pii_masked: {type: count}` — KHÔNG ghi giá trị gốc. Câu hỏi mở (Phượng + người implement): mask im lặng hay báo người dùng "đã ẩn N thông tin cá nhân"? Đề xuất: báo (minh bạch, đúng LD-D-007 tinh thần disclosure).
3. **FE tab Báo cáo gốc**: filter theo thời gian (preset Hôm nay/7 ngày/30 ngày/Tất cả), sort mới↔cũ theo `created_at`, **group theo ngày** (header "Hôm nay/Hôm qua/dd·mm") — group theo team là phụ, làm nếu còn giờ. Thuần FE, không đổi API.

**Trạng thái:** §1/§2 (điều kiện nhập + PII) GHI NHẬN — CHƯA IMPLEMENT. **§3 (FE filter/sort/group) ĐÃ CODE 19/07** (`[lead]`, Lead chốt làm luôn): toolbar tab Báo cáo gốc — preset Tất cả/Hôm nay/7 ngày/30 ngày (theo ngày local) + toggle chiều sắp xếp theo `created_at` + gom nhóm theo ngày (header Hôm nay/Hôm qua/dd·mm·yyyy, bật mặc định); thuần FE 1 file `repository/page.tsx`, không đổi API; verify `tsc --noEmit` pass toàn frontend (chuẩn CR-034). **Web CHƯA rebuild** — còn file WIP của Nam; Nam build đợt tới là lên live, Tú review UX toolbar + wording nhãn chờ Phượng.

**Impact / handoff khi implement:**
- **Đức/Đông** — extract.py: guard điều kiện nhập + gọi module mới (đề xuất `backend/app/pii.py` regex thuần + unit test: mask đúng type, không mask tên, span vẫn khớp sau mask).
- **Nam** — FE: ~~toolbar filter/sort/group tab documents~~ (Lead đã làm, review lại khi rảnh); hiện badge "đã ẩn N thông tin cá nhân" nếu chốt phương án báo.
- **Phượng** — wording 422 + nhãn placeholder + câu báo mask; neo scope PII vào `docs/BA/01`.
- **Pitch/JUDGE-PACK** — sau khi code xong: `CP2-POSITIONING` chuyển "sàng lọc PII lúc nhập" từ pilot-story → đã-có (retention VẪN là pilot, đừng claim); JUDGE-PACK 05_safety thêm mục này.
- **Demo/seed** — seed 07_vaic_story đi đường seed.py (không qua mask): rà content seed có SĐT/email synthetic không — nếu có thì cân nhắc giữ 1 chỗ để demo sống tính năng mask khi paste U-01.
