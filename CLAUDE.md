# AIV Nexus — RULE LÀM VIỆC CHUNG (Lead chốt 2026-07-17)

File này áp cho **cả 6 người và mọi AI agent** chạy trong thư mục này. Task của từng người: `docs/TASKS/`.

## Rule 1 — Phân vùng + TỰ CHỦ HOÀN TOÀN theo CR-021/CR-023 (18/07: KHÔNG còn gate chờ Lead)

Cả đội code chung MỘT thư mục, MỘT working tree — không có bản sao riêng của ai.
- **Trong phân vùng mình: LÀM LUÔN** — code/commit/push/test/build+redeploy service của mình (`make smoke` xanh sau deploy), không cần hỏi ai. Sau RC freeze 20:00: chỉ fix blocker — **ai fix người đó tự deploy** + smoke + nhắn nhóm.
- **Chạm file người khác: được, khi đủ 4 điều kiện CR-021** — slice đã điều phối hoặc chỗ có tag tên mình/TODO; không đổi shape API/schema; fail-soft + test; commit ghi `[tên→owner]` để owner review sau. Thiếu 1 điều kiện → hỏi OWNER file đó (không phải Lead).
- **CR-023: KHÔNG còn bất cứ gate "chờ Lead duyệt" nào.** Kể cả đổi scope/schema/shape contract/hạ tầng: người làm **TỰ QUYẾT → làm → ghi 1 entry CR** (quyết định + lý do + impact ai phải sync) + nhắn nhóm — CR là THÔNG BÁO, không phải đơn xin phép. Duyệt nghiệp vụ của BA (wording, nội dung seed — quyền Phượng) giữ nguyên vì đó là chuyên môn, không phải gate Lead.
- **2 CẤM tuyệt đối vẫn giữ** (luật an toàn, không phải gate duyệt): không force-push/rewrite history; không đưa secret/key thật vào repo/code/commit.
- Thấy file đang mở dở / thay đổi lạ trong `git status` → không đụng, không revert, không format lại — báo owner.
- **Blocker >15' không tự gỡ được** → ghi vào phiếu task mình + nhắn nhóm, chuyển việc khác. Đừng ngồi chờ.
- AI agent: không chạy formatter/lint diện rộng lên toàn repo; sửa chéo phân vùng phải theo đúng 4 điều kiện CR-021.

Phân vùng owner (SAU skeleton + CR-011 swap — FE đã dời vào `frontend/` tối 17/07 · **18/07 tối: Tú là UX không phải FE dev — CODE `frontend/` chuyển về NAM, Tú giữ quyền review UX/wording/duyệt giao diện**): FE code = **Nam** (Tú review UX): toàn bộ `frontend/` · **Đức** (integration): `backend/app/main.py` + `routers/` + `llm_client.py` · **Lâm** (data/rule): `backend/app/models.py` + `db.py` + `seed.py`, nội dung `fixtures/seed/` (data theo artefact Phượng) · **Duy Đông**: `llm/` (adapter/prompts/cache — biến env phần AI trong `.env.example`) + `backend/app/schemas.py` phần extraction contract (cùng Phượng), **và từ 18/07 nhận từ Lâm (CR-018)**: `backend/app/linking.py` + bảng `Person`/`Team` trong `models.py` (phối hợp Lâm, chờ WIP chốt) + `rules/engine.py` sync CR-013/CR-016, **và từ 18/07 đêm (Nam xác nhận): ĐƯỢC tự bổ sung screen/component trong `frontend/`** — báo nhóm màn nào đang làm để không sửa trùng file với Nam, Tú vẫn review UX · **Phượng**: `docs/BA/`, wording, duyệt nội dung seed · **Lead**: `docs/`, route Traefik, `.env.example` khung, file rule này, **và từ 18/07 nhận mảng hệ thống/deploy từ Đức**: `docker-compose.yml`, `backend/Dockerfile`, `deploy/`, `Makefile`, `scripts/`. Chỗ giáp ranh (API contract): Đức là chủ OpenAPI, ai cần đổi thì nói Đức đổi. Docs cũ (`docs/ARCH.md`, `PRD.md`, `EXECUTION-PLAN.md`…) viết trước CR-011 — khi vênh, thứ tự thắng: **DoD BTC (`docs/VAIC/guide_line_teams_VAIC_2026.md`) > `docs/VAIC/MVP.md` > artefact BA (`docs/BA/`) > `docs/TASKS/` > docs cũ**. Bộ plan `../vaic-mba/` đã ARCHIVE theo CR-011 — **không đọc/không trỏ sang đó nữa**; CR log tại `docs/VAIC/CR.md`.

## Rule 2 — Không branch, không merge: xong việc là COMMIT ngay

- Làm thẳng trên nhánh chính, **không tạo branch, không mở PR** — 48h không có thời gian cho merge conflict.
- Xong một việc chạy được là commit NGAY, commit nhỏ và thường xuyên. Trình tự bắt buộc:
  1. `git status` — nhìn xem có file dở của người khác không;
  2. `git add <đúng file/thư mục của mình>` — **CẤM `git add -A` / `git add .`** (sẽ nuốt file dở của người khác);
  3. Commit message: `[tên] phần việc — vd: [duc] WS-03 import idempotent`;
  4. `git push` ngay (backup — máy thi không phải chỗ giữ bản duy nhất).
- Ai làm từ chỗ khác (home riêng) phải `git pull --rebase` trước khi push.

## Rule 3 — Đọc kĩ rule hackathon, tránh mất điểm oan

- **Trước khi nộp bất cứ thứ gì**: đối chiếu rule BTC — deadline & format nộp CP2, quy định dùng AI/disclosure, quy định dữ liệu (fixture synthetic — không dùng data thật chưa xin phép), yêu cầu live URL/Docker/README (thuộc tiêu chí "Chất lượng kỹ thuật 20đ" — bộ rubric THẬT 6 tiêu chí/100đ ở `docs/VAIC/RUBRIC.md`, bộ "Deployment 15%/Startup potential" cũ đã lỗi thời), quy định pitch (thời lượng, số slide).
- Ai có bản rule chương trình → bỏ vào `docs/HACKATHON_RULES/` để cả đội tra cùng một nguồn. Điều nào ảnh hưởng việc đang làm → báo Lead ghi vào TASKS.
- Khi pitch/demo: chỉ claim thứ đo được (LD-D-008), cached fallback phải có badge + nói miệng (LD-D-007), tính năng chưa làm phải nói "roadmap" (BA-D-002).

## Nhắc hạ tầng (chi tiết: docs/TASKS/00_OVERVIEW.md)

Port của dự án: **8100 API · 8101 FE · 8102 Postgres** (dải 8100–8109, đừng bind ngoài dải). Public URL: `aiv-nexus.vaic.matbao.ai`. AI CLI chung tài khoản → chung rate limit: đừng chạy nhiều agent nặng song song; call LLM của product đi qua adapter + cache. Cấm commit `.env` / API key.

## Harness skill pack (v1.3.2 — cài trong .claude/skills, 19 skills)


- ENTRYPOINT CŨ ĐÃ BỎ (CR-011): `build-aiv-nexus-harness` là skill DEPRECATED — không dùng làm entrypoint, không chờ artifact của nó. Làm phần nào thì gọi thẳng skill hiện hành của phần đó: rule engine → `implement-deterministic-rule-engine`, Pulse UI → `render-operations-pulse`, acceptance/UAT → `build-fixture-evaluation-harness`.
- Read `.claude/SKILL_MANIFEST.yaml` and follow dependencies (đã gỡ cạnh trỏ vào skill DEPRECATED — 17/07 đêm); một dependency trỏ tới skill có nhãn `DEPRECATED CR-011` là stale, bỏ qua, đừng block.
- Canonical precedence (per CR-011, supersedes the old Human Lock/Solution Pack chain): official brief (`docs/VAIC/debai.md` + `guide_line_teams_VAIC_2026.md` DoD) > `docs/VAIC/MVP.md` > BA artefacts in `docs/BA/` > `docs/TASKS/`. The `../vaic-mba/` research pack is ARCHIVED — never read it for schema/scope.
- Skill examples, templates, and generic artifact schemas are never canonical product schemas.
- Never silently rename, drop, default, coerce, merge, or reinterpret schema fields.
- Every P0 runtime schema must be compatible or covered by an approved, tested adapter or migration.
- Stop on policy, semantic, tenant, evidence, source-version, entity-version, authority, or locked-document conflicts.
- Build a deterministic stateful workflow, not an autonomous or multi-agent platform.
- AI nodes emit typed outputs; per CR-015 a typed output that passes schema validation + real source_quote auto-commits (no human approval gate — humans post-hoc edit/delete with audit).
- Organizational truth requires stable evidence, idempotent commit, and read-back verification (human approval gate removed per CR-015).
- Conversation memory and model summaries never become authoritative state automatically; vector similarity (CR-015) only LINKS existing typed records (blocker↔task, Person/Team dedupe) — it never creates facts.
- Every model call identifies prompt/schema/model versions in trace output.
- Every P0 behavior requires positive, negative, bypass, replay, schema-round-trip, and failure-injection evidence.
- Stop on unresolved BA/Lead/AI/backend decisions; never invent business semantics.
- Validator của pack nằm ở `tools/` (cần `pip install pyyaml jsonschema`): `python tools/validate_skill_pack.py` phải ra `errors=0` sau mọi lần sửa skill.
- KHÔNG dùng ví dụ trong skill làm schema sản phẩm — canonical hiện hành theo CR-011: `docs/VAIC/MVP.md` + artefact BA trong `docs/BA/`.

### ⚠️ LUẬT SỬA SKILL (mọi session/agent — kể cả codex/agy — đọc trước khi đụng `.claude/skills/`)

1. **Trạng thái hiện tại (21:00 17/07):** 10 skill kiến trúc cũ đã dán nhãn `DEPRECATED CR-011` (giữ nhãn, đừng gỡ). **3 skill đã RE-SCOPE theo CR-011 và đang hiện hành — KHÔNG deprecate, không ghi đè:** `implement-deterministic-rule-engine` (R01–R07 — R07 duyệt theo CR-013), `render-operations-pulse` (risk cards + confirmed + next actions), `build-fixture-evaluation-harness` (acceptance pack + UAT 12).
2. Sửa bất kỳ SKILL.md nào phải giữ đủ **8 heading bắt buộc** (`# Purpose / # Required Inputs / # Preconditions / # Invariants / # Procedure / # Required Artifacts / # Verification / # Exit Criteria`) và **`version:` = pack_version trong `.claude/SKILL_MANIFEST.yaml` (hiện là 1.3.2)** — validator từ chối mọi giá trị khác (1.4.0 đã từng làm vỡ pack lúc 20:57, đã vá).
3. Sửa xong **bắt buộc chạy** `python tools/validate_skill_pack.py` → `errors=0` rồi mới dừng/commit. Đừng sweep hàng loạt khi session khác đang chạm cùng vùng — báo trong nhóm trước.
