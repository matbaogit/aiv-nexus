# Lâm (DEV — data/rule engine) — checklist (re-scoped CR-011: SWAP với Đức)

Vai theo guideline: **database, retrieval, task/dependency model, rule engine**. Docker/deploy giờ là của Đức. Lâm được đọc seed thoải mái (người đo baseline giờ là Đức).

🌅 **SÁNG 18/07** (đêm qua Nam takeover theo CR-018, xem `BRIEFING-18-07.md`):
1. **Review `5511d7c`** — WIP của em bị commit hộ (models v2 pgvector + engine R01–R07/UUID + test PG). ✅ **Lâm XÁC NHẬN 18/07**: đã review engine khớp CR-013/CR-016 và viết 13 unit test đè lên chính engine đó (`tests/test_rules.py` — 4 tình huống seed, ca âm, precedence, determinism) — xanh cả.
2. **SEED BẢN 04 (CR-014) — việc chặn acceptance nặng nhất toàn dự án**: chi tiết ở mục A dưới. Nội dung chờ Phượng duyệt, phối hợp sớm.
3. Person/Team + linking/dedupe: **Đông ĐÃ làm xong và ghép vào extract** (CR-018/CR-020, chạy live) — em không cần làm nữa, chỉ đọc để nắm schema quanh models.
4. ⚠ Test backend từ giờ CHỈ chạy qua `backend/scripts/test_pg.sh` — conftest có guard mới chặn dbname `nexus` (suýt có sự cố xóa seed demo, xem commit `f108b86`).
5. **Q3 refuse oan — CHẨN ĐOÁN LẠI (Lâm verify chiều 18/07, có bằng chứng):** chẩn đoán cũ "retrieval AND-match" **SAI** — `search.py` đang OR-match (`any()`, dòng 55) và `tests/test_retrieval_seed.py` Q3 hit đúng "Poster final" trên seed thật. Verify trên LIVE: POST Q3 → refuse, nhưng audit ghi `provider=gemini, request_id=Wf5aatPUI431juMPptT7wAg` → **retrieval CÓ hit, model ĐÃ được gọi, refusal đến từ compose (INSUFFICIENT_EVIDENCE)**. Root cause thật: **evidence block gửi model chỉ có quote+type+created_at, THIẾU `author`** — model nhìn *"Poster em làm được 2 bản"* không thể biết "em" là Hà → từ chối là đúng logic gate chống bịa. Câu dạng "Ai...?" sẽ chết hết ở compose dù retrieval đúng. **Hướng sửa đúng: thêm `author`/`team` của source vào evidence block** (`routers/search.py` dict evidence + `llm/adapter/facade.py` render attr, fail-soft khi thiếu) — chạm vùng Đức+Đông, đi theo 4 điều kiện CR-021, cần làm TRƯỚC acceptance 21:30. → **Nam chốt CR-022 chiều 18/07, TRÙNG chẩn đoán của em + mở rộng hybrid vector: Đông thực thi theo `docs/VAIC/SPEC-RAG-SEARCH.md`** (evidence kèm record_title + owner/author — đúng ý em — cộng nhánh pgvector + backfill + kill-switch `SEARCH_VECTOR`). Keyword của em giữ nguyên làm fallback; em chỉ review diff sau.

## A — tối 17/07 → 09:00 18/07 (chờ artefact 01+02 của Phượng để chốt tên field)
- [x] **Postgres schema** theo entity MVP.md (BA-P0.1): `source_documents` (immutable — không UPDATE/DELETE) · `tasks` · `blockers` · `decisions` · `actions` · `audit_log`; record state `draft|confirmed`; enum đúng glossary; mọi bảng fact có `source_quote` + FK về source
- [x] **Seed loader** idempotent thật (sáng 18/07): dedupe theo `seed_key` (fact) / `content_hash` (source) / `name_normalized` (person·team) — không còn dò `title`; **ngày tương đối `T±n`** theo BA/04 §2 (override `SEED_BASE_DATE`); nạp 1 lệnh `python -m app.seed`, chạy lại `+0`. *Alembic KHÔNG làm (đang `create_all`, đủ cho UAT-03 — chỉ làm nếu dư giờ trước freeze).*
- [x] **Nhập seed data BA/04 (CR-014)**: `fixtures/seed/04_workshop.json` — 11 update + 3 note + 14 task + 4 blocker + 3 decision + 8 person + 4 team (đúng count UAT-03; **U-01/T-01/B-01 cố ý KHÔNG seed** — để paste sống UAT-04). Verify trên DB pgvector tạm: seed `+47`, chạy lại `+0`, `evaluate()` ra **13 card khớp từng dòng bảng §5–6** (3 high: B-02 R01+R06 · T-05 R07 · T-14 R07; T-15 + done im lặng). ⚠️ **Chờ Phượng sửa giọng 12 update** (BA/04 §10.1 — không đổi nghĩa/ngày/rule) rồi mới nạp DB demo live. ⚠️ Q6 "ngân sách": seed dùng chữ "khoản in ấn" để keyword-retrieval không va câu refusal — Phượng xem lại wording chỗ U-06/B-02. → ✅ **Phượng OK giữ "khoản in ấn" (18/07)** — chữ đọc được, giọng volunteer ổn; giữ nguyên để không phải re-seed (dry-run đã 6/6 pass). Không đổi.

## B — 18/07 sáng
- [x] Query lớp đọc cho Pulse: blockers theo risk, tasks gần hạn/quá hạn/stale, dependency đếm số task bị chặn
- [x] **Retrieval cho Memory Search**: keyword match trên confirmed records + source quotes, không match → refusal (code `routers/search.py` chạy từ trước; **18/07 trưa verify bằng `tests/test_retrieval_seed.py` trên SEED THẬT**: Q2–Q5 hit đúng record + đúng nguồn, Q1 hit B-01 sau mô phỏng paste sống, Q6 refuse end-to-end). ✅ **Rủi ro Q6 ĐÓNG (đã báo Đông+Nam, verify 2 lần trên live)**: retrieval có nhả hit cho câu ngân sách nhưng compose gate refuse đúng cả trước lẫn SAU khi hybrid bật (audit `provider=gemini` INSUFFICIENT) — evidence giàu hơn không làm model bịa số.

## C — 18/07 chiều
- [x] **Rule engine R01–R06** (matrix Phượng — artefact 03), deterministic, chạy khi build Pulse:
  - R01 external_dependency/approval đang chặn → At Risk · R02 chặn ≥2 work item → High · R03 task chưa done, deadline ≤48h → At Risk · R04 task không update >3 ngày → Watch · R05 thiếu owner/deadline → Watch · R06 blocker deadline ≤24h hoặc quá hạn → High
  - **Precedence: item trúng nhiều rule → mức cao nhất, giữ danh sách rule match**; cùng dữ liệu → cùng kết quả (unit test 4 tình huống seed + non-blocker phải im)
- [x] Mỗi alert kèm evidence (source_quote) + suggested next action (từ extraction hoặc template rule)

## D — 18/07 tối
- [ ] 21:30 acceptance: 3 risk cards đúng expected; search trả đúng 6 câu (+2 câu brief P0.7 — xem runbook #2); trực fix data/query — **dry-run live 8/8 + Pulse 15 cards ĐÃ pass chiều 18/07 sau hybrid** — tối chỉ chạy lại trên public URL
- [ ] Sau acceptance: freeze schema + seed

**Runbook trực 21:30 (Lâm chuẩn bị chiều 18/07):**
1. Pulse: `curl -s https://aiv-nexus.vaic.matbao.ai/api/v1/pulse` → kỳ vọng **14 cards** = 13 seed (3 high: B-02·T-05·T-14) + B-01 `R01+R02 high` (sau paste U-01). *(Live đang 15: có card probe DISP-24 "Kiểm tra attribution: task test" — **quyết định 18/07 chiều: KHÔNG ai xóa ngoài Đức** (record của Đức, xóa thì qua `DELETE /api/v1/records/task/93b74686-...`); theo luật chấm §9 card đúng luật ngoài kỳ vọng KHÔNG fail, chỉ xấu demo + lệch count UAT-03 ±1; nếu chạy `seed --reset` (vòng giọng Phượng) nó tự biến mất. Người trực đếm 15 hay 14 đều đúng tùy probe còn hay không.)*
2. Search: **8 câu** = 6 câu BA/04 §8 + 2 câu brief P0.7 (*"Điều gì đang chặn workshop tháng 8?"*, *"Tại sao team quyết định tổ chức offline?"*) — Q1–Q5 + 2 câu brief phải trả lời kèm source, Q6 ngân sách phải REFUSE. ✅ **Re-verify LIVE 8/8 PASS ~15:00 18/07 SAU khi hybrid bật** (`SEARCH_VECTOR=on`, api restart 12:07 — đường retrieval ĐỔI so với dry-run trước nên Lâm test lại toàn bộ): Q3 *"Hà phụ trách poster"* 3 src, Q6 vẫn refuse, câu brief "chặn workshop tháng 8" ghép poster+banner từ 2 nguồn — hybrid không phá gì, còn khỏe hơn keyword. Suite tự xác nhận độc lập **124 pass** (khớp số Đức `4ed65c1`). Test đồng bộ: `test_retrieval_seed.py` gọi thẳng `_retrieve()` + 2-pass stopword, assert owner-enrich Q3/Q4.
3. **Phượng giao giọng mới** → sửa `fixtures/seed/04_workshop.json` → trong container api: `python -m app.seed --reset` (guard ALLOW_RESET; KHÔNG nạp đè — source bất biến, hash đổi sẽ tạo bản đôi) → **paste lại U-01** (demo arc) → chạy lại bước 1+2. ⏰ **DEADLINE MỀM (Lâm tính 14:11): giọng phải về TRƯỚC ~19:00** — vòng reset+paste+re-verify (8 câu + Pulse) cần ~1h đệm trước freeze 20:00; về sau 19:00 thì đề nghị GIỮ giọng nháp hiện tại (đã 8/8 pass, judge không biết bản nào là nháp) — đổi giọng sát giờ rủi ro cao hơn giá trị.
4. Freeze sau acceptance: `git tag freeze-18-07 && git push origin freeze-18-07`; sau đó chỉ sửa data/query khi có bug, không đổi schema.
5. ⚠️ **KNOWN-LIMITATION (không phải bug, đừng hoảng lúc trực):** resolver `deadline_text→deadline_at` CHƯA implement (ghi chú models.py #3) → **record paste-live có `deadline_at=NULL`** → R03/R06/R07 im với chúng, chỉ R01/R02/R04/R05 chạy. Verify 18/07 chiều: B-01/T-01 live đều NULL, card B-01 = `R01+R02 high` (KHÔNG có R06 — ĐÚNG kỳ vọng, BA/04 §5 đã lường: "high đến từ R02"). Record SEED có deadline đầy đủ → 3 high acceptance không ảnh hưởng. **Demo/pitch KHÔNG được hứa "paste update có deadline → báo sắp trễ hạn"** — judge hỏi thì trả lời roadmap (BA-D-002). Đã nhắn Phượng+Nam. ✅ **CHỐT 18/07 chiều (xác nhận chéo 2 phía)**: để SAU freeze — verify độc lập khớp nhau: engine guard None sẵn (im lặng không crash), seed có deadline thật nên 13 card đủ rule, acceptance không ô nào cần deadline-risk trên record paste sống; roadmap đã ghi cả ở `backend/API-FLOW.md`, thiết kế để sẵn ở mục "Resolver" cuối phiếu.

## E — 19/07 sáng
- [ ] Hỗ trợ UAT 12 case (Phượng chấm); tối ưu nhỏ nếu có bug — không đổi schema

---

## Trạng thái (tự rà theo code 18/07) — checklist này CŨ hơn CR-013/015/016

⚠️ Checklist viết trước CR-013 (matrix thành R01–**R07**), CR-015 (pgvector vào scope), CR-016 (id UUID). Đối chiếu code thật:

**✅ Xong (đã tick):**
- Schema `models.py` v2 — 6 bảng + `extraction_runs`; enum bằng CHECK; `state`+`confirmed_at/by` ràng buộc; `source_quote`+FK. *Immutability đang ở tầng app (chưa trigger Postgres).*
- Rule engine — thực ra **R01–R07** (CR-013): R01 mọi loại blocker, so hạn theo NGÀY, R07 quá hạn, precedence, `item_id` UUID, tiebreak `created_at`. Verify functional + 28 test PG xanh.
- Pulse read-query + alert kèm evidence/next action. *Dependency đếm theo split `";"` (CR-012), CHƯA phải vector-link.*

**◐ Một phần:**
- Retrieval Memory Search (`search.py`) — keyword OR-match, chạy, đủ cho Q1–Q5 (toàn tiếng Việt). ✅ **Song ngữ Anh↔Việt: ĐÓNG — Nam chốt 18/07 chiều: 6 câu search acceptance là TIẾNG VIỆT, không làm máy dịch song ngữ.** (Ca live refuse *"what is blocking registration?"* trong audit giờ vô hại — ngoài phạm vi acceptance.)

**☐ Chưa làm:**
- ~~Nạp seed vào DB demo live~~ — ✅ **seed ĐÃ trên live chiều 18/07** (15 task/5 blocker confirmed, Pulse + 6 câu search chạy trên đó, dry-run pass). Việc CÒN LẠI chỉ là vòng giọng: **Phượng giao 12 update đã duyệt → `python -m app.seed --reset` + paste lại U-01** (runbook mục D bước 3 — KHÔNG nạp đè, source bất biến sẽ tạo bản đôi).
- ~~Alembic migration~~ — ✅ **CHỐT BỎ 14:11 18/07 (Lâm tự quyết theo CR-023)**: `create_all` pass UAT-03, schema freeze 20:00 tối nay thì migration không còn giá trị cho cuộc thi; thêm alembic 6h trước freeze = rủi ro mới không đổi lấy gì. Nếu dự án sống sau thi → việc đầu tiên của phase pilot.
- D (acceptance/freeze) và E (UAT) — theo mốc giờ, chưa tới.
- **Resolver `deadline_text→deadline_at` — ✅ CHỐT SAU FREEZE (18/07 chiều, xác nhận chéo: engine None-safe, acceptance không cần deadline-risk paste-live; roadmap cũng ở `backend/API-FLOW.md`).** Thiết kế để sẵn khi được bật đèn xanh (sáng 19 sau UAT, hoặc thành slide roadmap):
  · Pure function vùng Lâm: `resolve_deadline(text: str, anchor: datetime) -> datetime | None` — **neo `anchor = source.created_at`** (models.py #3 + docs/BA/03 §5), KHÔNG neo ngày nạp.
  · Vocabulary tối thiểu: "hôm nay/mai/ngày mai" · "hôm qua/hôm kia" (quá khứ, cho ca R07 kiểu U-12) · "thứ Hai…thứ Bảy/Chủ nhật" (thứ X kế tiếp sau anchor) · "tuần này/tuần sau/tuần tới" · "cuối tuần" · "dd/mm" · "trước X" → resolve X. **Parse không được → trả `None`** (fail-soft — để NULL cho R05 lo, KHÔNG đoán bừa, cùng triết lý refusal của search).
  · ⚠️ 2 semantics PHẢI hỏi Phượng trước khi code (cấm tự nghĩ): "thứ Năm" viết vào đúng thứ Năm = hôm nay hay tuần sau? · "tuần sau" = anchor+7 hay thứ Hai tuần kế?
  · Wire: 1 dòng trong `routers/extract.py` (vùng Đức — phân công như CR-022: Lâm resolver+test, Đức nối). Sau khi wire: **chạy lại dry-run Pulse** — deadline được điền có thể đổi level card theo ngày demo (lý do đúng để "sau freeze").
  · Timezone: dùng CHUNG `VN_TZ` với engine/seed; so ngày phải astimezone(+07) trước `.date()`.

**✅ Cập nhật sáng 18/07 (sau khối 🌅):**
- Seed loader viết lại: idempotent theo `seed_key`/`content_hash`/`name_normalized`, ngày offset `T±n` (BA/04 §2), seed cả `persons`/`teams` (bảng của Đông — dùng chung `normalize_mention` để dedupe khớp linking; ✅ **Đông ĐÃ DUYỆT `_seed_entities` 18/07**: marker `mention_trace="seed"` đúng provenance, không vi phạm CR-015 §3, `resolve_person` append record_id thật khi live dedupe trúng → audit đủ).
- Fixture `04_workshop.json` đủ bản 04, giữ U-01/T-01/B-01 cho demo sống. Verify DB tạm: +47/+0, 13 card khớp BA/04 (3 high, T-15 im). `seed.example.json` → `.tpl` (ra khỏi glob, không lệch count).
- `tests/test_rules.py` — 13 unit test R01–R07: 4 tình huống seed + ca âm T-15 + done-im-lặng + precedence giữ đủ `rules[]` + determinism + sort. Suite `test_pg.sh`: **70 pass** (57 cũ + 13 mới).

**✅ Cập nhật trưa 18/07 (dry-run acceptance):**
- `tests/test_retrieval_seed.py` — 6 câu BA/04 §8 chạy trên fixture seed THẬT (nạp bằng chính hàm `app.seed`). **Dry-run bắt được 1 lỗi thật trước 21:30**: fact seed thiếu `source_id` → source card không bấm về nguồn được → UAT-08 sẽ fail. Đã fix: fixture khai `seed_ref` (U-xx/M-xx) + `source_ref`, loader resolve thành FK thật (17/17 fact có nguồn đúng mapping §3–5; ref sai → loader fail to, không nạp data cụt evidence).
- `ensure_immutability_triggers()` (models.py, gọi từ seed.py): trigger Postgres chặn UPDATE/DELETE `source_documents` + `audit_log` — trước chỉ enforce tầng app. Route hậu kiểm (`records.py`) không bị vạ lây. `tests/test_immutability.py` 5 test. ✅ *Đức ĐÃ nhận đề xuất — `main.py:51` gọi sau `create_all` (verify 18/07 chiều).*
- Suite `test_pg.sh`: **82 pass** (70 cũ + 7 retrieval + 5 immutability). Re-verify DB tạm: seed +47/+0, 13 cards, trigger chặn UPDATE OK.

**➕ Đã làm thêm, NGOÀI checklist cũ (do CR-015/016):**
- Cột `embedding vector(3072)` trên tasks/blockers + `ensure_vector_extension/indexes` (HNSW halfvec, vì 3072>2000); sinh embedding lúc extract. Image compose → `pgvector/pgvector:pg16`.
- Test suite chuyển từ SQLite sang **Postgres pgvector thật** (`tests/conftest.py` + `backend/scripts/test_pg.sh`).

**Còn thiếu theo CR-015:** ~~bảng `person`/`team` auto-create; code dùng embedding để link blocker↔task + dedupe~~ — ✅ **Đông đã làm xong đêm 18/07** (DISP-12v2 + `01aab0b`, chạy live). ~~Việc CÒN LẠI của Lâm chỉ là: **seed bản 04**~~ — ✅ **xong sáng 18/07** (loader + fixture + test, xem khối "Cập nhật sáng 18/07" trên). Còn chờ: **Phượng duyệt giọng → nạp DB live** + (nếu Nam giao) retrieval song ngữ.
