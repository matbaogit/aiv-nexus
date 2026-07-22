# Architecture — AIV Nexus

> ⚠️ **SUPERSEDED (CR-011, 17/07 tối)** — viết trước khi swap canonical; giữ để tham khảo.
> **Nguồn sự thật hiện hành:** [`docs/VAIC/MVP.md`](VAIC/MVP.md) (kiến trúc chốt + extraction contract) + artefact BA ([`docs/BA/`](BA/)). CR log: [`docs/VAIC/CR.md`](VAIC/CR.md).
> Các tham chiếu `10_IMPLEMENTATION_PLAN/…`, event-sourcing, CAP-001..020 bên dưới thuộc pack `vaic-mba/` đã **ARCHIVE — không build theo**.
> **Stack (vẫn đúng):** Backend **Python/FastAPI** · Frontend **Next.js 16** ·
> **PostgreSQL 16** · Docker Compose · Traefik.
> **Review:** đã qua 1 vòng codex (GPT-5.6) 17/07 — các điểm chặn đã merge (xem Phụ lục).

## 0. Sơ đồ tổng

```mermaid
flowchart LR
    subgraph web[web — Next.js :3050]
      UI[7 surface S1–S7]
    end
    subgraph api[api — FastAPI :8000, không publish host]
      ORCH[Orchestrator]
      VAL[Schema + Span Validator]
      PROJ[Projector deterministic]
      PULSE[Pulse Renderer deterministic]
      EVAL[Eval Harness]
      ADP[LLM Adapter]
    end
    DB[(Postgres 16\nevent store + projection)]
    FPT[FPT Serverless Inference]

    UI -- "rewrites /api/* → http://api:8000" --> api
    ORCH --> ADP --> FPT
    ORCH --> VAL --> DB
    PROJ --> DB
    PULSE --> DB
    EVAL --> DB
```

Traefik (file `/run/preview-routes/aivnexus.yml`) route `aivnexus.vaic.matbao.ai` → `web:3050`.
Một origin public duy nhất → **không CORS**; API không bind port host (port host chỉ chiếm 3050).

## 1. Quyết định stack & lý do

| Lớp | Chọn | Lý do |
|---|---|---|
| Backend | FastAPI (Python 3.12) + Pydantic v2, **sync endpoints** | Pydantic là validator tự nhiên cho strict JSON contract của 2 LLM node; sync + pool đủ cho demo 1 reviewer, tránh async phức tạp trong 48h |
| DB access | psycopg3 + SQL thuần, **không ORM** | Append-only event store + rebuild projection viết SQL thẳng dễ đúng hơn ORM; migration = file SQL đánh số + runner nhỏ (không Alembic) |
| Frontend | Next.js 16 App Router (code hiện tại, dời vào `frontend/`) | Đã có sẵn TailAdmin components; theo UI-INTEGRATION-PLAN |
| FE↔BE | Next.js `rewrites()`: `/api/*` → `${API_INTERNAL_URL}` | Không CORS, không lộ API. Compose: `http://api:8000`; dev trên host: `http://localhost:8000` — **set qua env, trong container KHÔNG dùng default localhost** |
| LLM | 1 adapter duy nhất → FPT Serverless Inference (OpenAI-compatible), JSON mode, temperature 0 | Đổi model không sửa call site (LD-D-006); validate bằng Pydantic + retry 1 lần kèm validator feedback |
| Deploy | Docker Compose 4 service: `db`, `migrate` (one-shot), `api`, `web` | `depends_on: condition: service_healthy`; healthcheck cho db (`pg_isready`), api (`/healthz`), web (`/`) |

## 2. Layout repo (tái cấu trúc 1 lần tại Slice 0)

```
aiv-nexus/
  frontend/                 # Next.js hiện tại dời vào (src/, public/, package.json)
  backend/
    app/
      main.py               # FastAPI app, /healthz
      api/                  # routers — mỗi route tag CAP-xxx (test traceability tự động)
      domain/               # Pydantic models 12 canonical object + state machines (file 03 §4)
      services/             # orchestrator, projector, pulse_renderer, matcher
      llm/                  # adapter FPT, prompts/ (version hoá), cache/ fallback
      eval/                 # harness EVAL-001..011, MET-001..012, golden script runner
      db/                   # pool, migrations/*.sql, migrate.py, seed.py, reset.py
    tests/                  # pytest — xem §8
    pyproject.toml          # uv; ruff
  fixtures/v1/              # F-01..F-14 + ground_truth/ + manifest.json (hash)
  evidence/                 # EVID-* theo rehearsal
  docker-compose.yml
  docs/
```

Quy tắc chuyển đổi (làm NGAY đầu Slice 0, **1 commit duy nhất, trước khi ai code**, báo cả team
vì working tree chung): `git mv` src/public/config vào `frontend/`; gỡ `pg`, `@types/pg`, `tsx`,
`scripts/migrate.ts`, script `db:migrate` khỏi package.json — migration thuộc backend, tránh 2
nguồn migration. *(Codex đề xuất giữ FE ở root cho đỡ conflict — không nhận: compose/CI chưa
tồn tại nên chưa có gì phụ thuộc root, và 2 hệ package manager lẫn ở root làm bẩn Docker context.)*

## 3. Data model — 14 bảng từ 12 canonical object (file 03)

| Bảng | Object | Ghi chú |
|---|---|---|
| `source_document` | SourceDocument | Immutable tuyệt đối |
| `import_run` | — | Status IMPORTED / DUPLICATE_NOOP / REJECTED_* |
| `observed_claim` | ObservedClaim | Record bất biến; SourceSpan nhúng JSONB `{source_id, source_content_hash, start_offset, end_offset, quoted_text}` |
| `derived_assessment` | DerivedAssessment | BlockerCandidate = (BLOCKER, CANDIDATE) — alias, không bảng riêng |
| `review_event` | ReviewEvent | Append-only; `id BIGSERIAL` = đồng hồ EVT; envelope đủ: `action, target_type, target_id, old_value, new_value, reviewer, authority_scope, occurred_at, schema_version, idempotency_key` |
| `clarification_request` / `clarification_response` | ClarificationRequest/Response | Response là evidence input, zero projection effect |
| `current_operational_item` | CurrentOperationalItem | **Projection — xóa/rebuild được** |
| `decision_version` | DecisionVersion | **Chỉ projector ghi**, từ event |
| `operations_pulse` | OperationsPulse | Artifact JSONB gắn state_version |
| `evaluation_run` | EvaluationRun | FAIL (metric) tách ERROR (hệ thống) |
| `processing_failure`, `audit_log` | — | Scoped failure + audit mọi capability |
| `projection_meta` | — | 1 dòng: `state_version` toàn cục + checksum |

### Bất biến thi hành ở tầng DB (không chỉ code)

- **2 role Postgres:** `nexus_owner` (chạy migration, sở hữu bảng) và `nexus_app` (runtime) —
  `nexus_app` chỉ có INSERT+SELECT trên các bảng immutable/append-only (`source_document`,
  `observed_claim`, `derived_assessment`, `review_event`, `clarification_*`, `audit_log`);
  có UPDATE/DELETE chỉ trên bảng projection/artifact. REVOKE suông không đủ vì owner luôn
  ghi được.
- Idempotency bằng unique index: `(content_hash, fixture_version)` trên source_document
  (đúng ngữ nghĩa CAP-001: trùng → `DUPLICATE_NOOP` = success); `(source_id, source_version,
  prompt_version, claim_hash)` trên observed_claim (CAP-012 — re-run extraction không nhân đôi);
  `idempotency_key` unique trên review_event (retry HTTP không tạo event đôi — FE sinh key).

### Quy ước SourceSpan & Unicode

- `raw_content` chuẩn hoá **NFC** ngay lúc import, trước khi tính `content_hash`.
- `start_offset/end_offset` đếm theo **Unicode code point** (ngữ nghĩa `len()` Python).
- Validator (ARC-005): `quoted_text == raw_content[start:end]` — sai → claim `UNSUPPORTED`.
- **FE highlight bằng cách tìm `quoted_text` trong raw_content, KHÔNG dùng offset** — né lệch
  UTF-16 của JS; offset chỉ phục vụ validator + locator `FIX-v1:SRC-v1-03:span(120,184)`.

## 4. Event-sourcing khép kín (bất biến quan trọng nhất)

> **Mọi thay đổi canonical state đều là 1 dòng `review_event`. Projector chỉ đọc
> `review_event` stream (+ dữ liệu immutable được event trỏ tới). Không tồn tại
> code path nào khác ghi vào state.**

- CAP-006 confirm/correct/reject/request-clarification → `ReviewEvent`.
- CAP-008 resolve conflict → `ReviewEvent(RESOLVE_CONFLICT, outcome)` — không phải update riêng.
- CAP-009 approve-send → `ReviewEvent(APPROVE_CLARIFICATION_SEND)`; CAP-011 apply →
  `ReviewEvent(APPLY_CLARIFICATION)`. CAP-010 capture response chỉ **append**
  `clarification_response` (immutable, PENDING_REVIEW) — không event, không hiệu ứng.
- `status` trên claim/assessment/clarification là **cột cache denormalized**, chỉ được update
  trong **cùng transaction** với event append tương ứng; rebuild projection phải cho ra đúng
  các status đó từ event stream (test determinism §8).
- `DecisionVersion` chỉ do projector tạo từ event CONFIRM/CORRECT trên claim DECISION hoặc
  RESOLVE_CONFLICT(SUPERSEDED).

### Transaction & lock discipline

- **LLM call luôn nằm NGOÀI transaction DB**: orchestrator đọc source (autocommit) → gọi model
  → validate → mở transaction persist. Không giữ connection khi chờ model.
- Ghi event: `pg_advisory_xact_lock(NEXUS_LOCK)` quanh append + fold incremental + bump
  `state_version` — tuần tự hoá tuyệt đối, 1 reviewer nên không bao giờ tranh chấp thật.
- Phòng treo: `lock_timeout=5s`, `statement_timeout=10s` trên session `nexus_app`; timeout →
  trả lỗi rõ, retry hữu hạn 1 lần ở service layer.
- CAP-015 rebuild: build vào bảng shadow `current_operational_item_new` trong 1 transaction →
  so checksum → swap (rename). Fail bất kỳ đâu → rollback, **bản cũ còn nguyên** (fail-closed).

## 5. API — map CAP → route (traceability)

Mỗi router tag `CAP-xxx`; pytest tự động assert mọi route có tag CAP hợp lệ (chống drift).

| CAP | Route | Ghi chú |
|---|---|---|
| 001/002 | `POST /imports` · `GET /sources` | Whitelist `.md/.txt/.json`; `DUPLICATE_NOOP` là success |
| 003+004+012 | `POST /extractions` | Orchestrator: Node 1 → span validator → persist PROPOSED (kể cả INVALID/UNSUPPORTED để audit) |
| 005 | `POST /assessments/propose` | Matcher deterministic chạy trước, Node 2 sau |
| 006/007 | `POST /review-events` · `GET /review-events` | Approval = chính event; authority theo PACK:10 → `AUTH_REJECTED`; **read-back `{event_id, new_status, state_version}` — FE cấm optimistic update** |
| 008 | `POST /conflicts/{id}/resolve` | Outcome ∈ SUPERSEDED / DIFFERENT_SCOPE / UNRESOLVED |
| 009/010/011/016 | `POST /clarifications` · `POST /clarifications/{id}/response` · `POST /clarifications/{id}/apply` · `GET /clarifications` | 3 bước KHÔNG gộp (CONS-005) |
| 013/014 | `GET /state/current` · `GET /state/query` · `GET /decisions/{id}/history` | Query câu hỏi + history = P1; thiếu evidence → `INSUFFICIENT_EVIDENCE` |
| 015 | `POST /projection/rebuild` | Shadow-swap, fail-closed |
| 017/018 | `POST /pulses` · `GET /pulses/{id}` | Precondition not-stale; publication gate 6 điều kiện (PACK:10); cùng state_version → bytes identical trừ `generated_at` |
| 019 | `POST /eval/runs` · `GET /eval/runs/{id}` | Baseline nhập tay; FAIL ≠ ERROR |
| 020 | `POST /demo/reset` | Chỉ enable khi env `DEMO_MODE=1` + token qua **header** (không query string, không log); không đụng fixture pack |

Mọi POST mutating nhận header `Idempotency-Key` (FE sinh UUID) → retry mạng không tạo bản ghi đôi.

## 6. Hai LLM node & fallback

- **Node 1 extraction:** input 1 SourceDocument → list ObservedClaim (Pydantic: claim_type
  7 enum, `unknown_fields[]`, evidence span). Prompt `prompts/extract_v1.md`, temperature 0.
- **Node 2 assessment:** input claims liên quan entity → DerivedAssessment (BLOCKER/CONFLICT,
  uncertainty, `evidence_claim_ids[]`) + clarification draft.
- Retry **đúng 1 lần** kèm lỗi validator; lần 2 fail → `ProcessingFailure` scoped, không
  partial promote (khớp manifest failure_injection).
- Concurrency: ThreadPoolExecutor **max 4** call song song, tổng deadline extraction 35s
  (khớp script demo 0:20–0:55), timeout 60s/call.
- **Cached fallback:** sinh bằng script chủ động `python -m app.llm.refresh_cache`
  (KHÔNG auto-ghi mỗi lần chạy — review diff rồi commit). Cache key + manifest đầy đủ:
  `{node, fixture_version, prompt_version, model_version, schema_version, source_content_hash,
  input_claim_ids_hash (Node 2)}` — adapter validate manifest khớp input hiện tại rồi mới dùng;
  lệch bất kỳ trường nào → không dùng cache. Khi dùng: `fallback=true` → UI badge
  **"DEMO FALLBACK"**, nói rõ với judge, **không tính vào metric/eval live**. Cache commit
  được vào repo public vì fixture 100% synthetic (đã lock) — vẫn quét gitleaks như mọi file.

## 7. Không-mục-tiêu kiến trúc (chặn over-engineering trong 48h)

Không: async SQLAlchemy · Alembic · message queue/Redis · WebSocket (FE đọc read-back/polling)
· microservices · vector DB · auth framework (reviewer = header `X-Reviewer`, demo 1 người)
· GraphQL · pnpm/uv workspace (2 folder rời đủ).

## 8. Testing (pytest — chạy trong CI từ Slice 1)

1. **Transition table** từ file 03 §4: đủ nhánh hợp lệ + không hợp lệ (AUTH_REJECTED).
2. **Span validator**: đúng/sai offset, NFC, quoted_text mismatch → UNSUPPORTED.
3. **Projector determinism**: fold từ 0 hai lần → identical; status cache == rebuild từ event.
4. **Negative CONS-005**: capture response rồi dừng → rebuild không đổi.
5. **Idempotency**: import trùng, re-extraction, replay POST cùng Idempotency-Key.
6. **Pulse determinism** + publication gate chặn F-11.
7. **CAP traceability**: mọi route có tag CAP-xxx.
Ưu tiên khi thiếu giờ: 1→4 trước (contract/projector), 5–7 sau — theo cut line Slice.

## 9. Thứ tự dựng (khớp EXECUTION-PLAN)

| Slice | Việc kiến trúc |
|---|---|
| 0 | `git mv` → `frontend/` (1 commit); skeleton `backend/`; compose up local (db+migrate+api+web, healthcheck); migrate v0 + 2 role; `/healthz`; **FPT smoke test qua adapter**; CI: ruff + pytest + next build + gitleaks |
| 1 | Migrations đủ 14 bảng; CAP-001/002; CAP-006/007 + projector; CAP-017 khung; **stub Node 1 đọc ground truth qua đúng Pydantic schema thật**; FE nối read-back; deploy Traefik sớm |
| 2 | Node 1 thật; matcher + Node 2; clarification CAP-009/010/011; refresh_cache lần đầu |
| 3 | CAP-019 harness; CAP-015 shadow rebuild + 4 case import; CAP-013/014 (P1 — chỉ sau khi CP2 checklist xong) |
| 4 | CAP-020 reset; hardening; rehearsal |

## 10. Rủi ro kiến trúc

| # | Rủi ro | Đối sách |
|---|---|---|
| 1 | Team quen JS hơn Python (Lâm/Đức) | FastAPI + SQL thuần là phần dễ; rủi ro thật ở projector → viết pytest transition table TRƯỚC khi code projector |
| 2 | Tái cấu trúc root đụng working tree chung 6 người | 1 commit `git mv` đầu Slice 0, trước khi ai code, báo team |
| 3 | Rewrites sai URL trong container (localhost → chính nó) | `API_INTERNAL_URL` bắt buộc set trong compose = `http://api:8000`; không có default im lặng trong image |
| 4 | 2 nguồn migration (Node cũ / Python mới) | Gỡ `pg`/`migrate.ts`/`db:migrate` ngay tại commit tái cấu trúc |
| 5 | Next.js build-time env | Chỉ server-side fetch qua rewrites; cấm `NEXT_PUBLIC_*` URL |
| 6 | Pool cạn vì call LLM dài | LLM ngoài transaction + max 4 concurrent + pool ≥ 8; lock/statement timeout |
| 7 | Cache fallback lệch input | Manifest validate đủ trường (§6) — lệch là từ chối dùng |

---

### Phụ lục — codex bổ sung gì, giữ/bỏ

**Giữ:** event-sourcing khép kín thành bất biến §4 (CAP-008/011 là ReviewEvent, status =
cache denormalized cùng transaction); 2 role Postgres thay REVOKE suông; LLM ra ngoài
transaction + giới hạn concurrency + lock/statement timeout; rebuild shadow-swap thay TRUNCATE;
envelope event thêm `schema_version` + `idempotency_key`; `Idempotency-Key` cho POST mutating;
compose healthcheck + migrate one-shot; reset cần `DEMO_MODE` env + token header; quy ước
Unicode NFC/code-point + FE highlight bằng quoted_text; cache manifest đủ
node/model/schema/hash + validate trước khi dùng; refresh_cache chủ động thay auto-write;
test traceability CAP thay docstring suông; đếm lại 14 bảng.

**Bỏ:** (1) đổi key idempotency import — `(content_hash, fixture_version)` là ngữ nghĩa
CAP-001 đã lock, cùng nội dung khác fixture_version *được phép* import lại theo thiết kế
versioning; (2) giữ FE ở root — chưa có gì phụ thuộc root, tách `frontend/` sạch hơn cho
Docker context; (3) hoãn gitleaks sang hardening — giữ từ Slice 0 vì repo sẽ public ở CP2
và EXECUTION-PLAN đã cam kết scan liên tục.
