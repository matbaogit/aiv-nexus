# PRD — AIV Nexus (VAIC 2026 · Checkpoint 1)

> ⚠️ **SUPERSEDED (CR-011, 17/07 tối)** — file này viết trước khi swap canonical, giữ để tham khảo.
> **Nguồn sự thật hiện hành:** [`docs/VAIC/MVP.md`](VAIC/MVP.md) + DoD BTC ([`guide_line_teams_VAIC_2026.md`](VAIC/guide_line_teams_VAIC_2026.md)) + artefact BA ([`docs/BA/`](BA/)).
> Bộ plan `vaic-mba/` (Human Lock, Solution Pack, manifest, 10_IMPLEMENTATION_PLAN) đã **ARCHIVE — không đọc để lấy schema/scope**.
> **Change control:** ghi CR vào [`docs/VAIC/CR.md`](VAIC/CR.md). Khi file này vênh với canonical → canonical thắng.
> **Review:** đã qua 1 vòng phản biện codex (GPT-5.6) ngày 17/07 — các điểm chặn đã merge.

---

## 1. Bối cảnh cuộc thi (ràng buộc cứng)

- **VAIC 2026** — hackathon AI-native **48 giờ**, bắt đầu 17/07/2026.
- **Track:** Đổi mới Sáng tạo — Track Owner **AI for Vietnam**. Đề: *Cross Team
  Operation Management and Communications*.
- Mốc nộp:

| Mốc | Hạn | Phải có |
|---|---|---|
| Checkpoint 1 | 18/07 · 11:00 | Tên dự án, track, mô tả giải pháp, hướng tiếp cận |
| Checkpoint 2 | 18/07 · <23:00 | **Live URL + GitHub public** |
| Nộp bài | 19/07 · 11:00 | Toàn bộ artifacts |
| Top 10 | 19/07 · 15:30 | Pitch/demo nếu được gọi |

- Bài nộp bắt buộc: slide pitch · video demo ≤5' · repo public · live URL ·
  project description · **AI collaboration log** · prototype demo được.
- Credit **FPT Serverless Inference** hết hạn 19/07 → demo phải gọi API thật,
  nhưng tiết kiệm credit khi test (cached fixture cho dev, gọi thật khi rehearsal/demo).

## 2. Rubric → chiến lược điểm

Nguyên tắc scope: **mỗi feature P0 phải chỉ được ô rubric nó ăn điểm; không map được → cắt.**

| Tiêu chí | Tỷ trọng | AIV Nexus ăn điểm bằng gì |
|---|--:|---|
| Problem relevance | 20% | Painpoint BTC nêu đích danh (update thủ công, blocker lộ muộn, mất institutional memory) → persona + workflow khóa đúng painpoint lớn nhất (DEC-002/003/004) |
| AI-native architecture | 20% | 2 LLM node có cấu trúc **trên critical path** (extraction + blocker/conflict assessment), evidence span bắt buộc, abstention — không phải chatbot gắn thêm |
| Technical execution | 15% | Schema validation, event sourcing append-only, projection deterministic, **eval harness đo được** (EVAL-001..010, MET-001..012), idempotent import |
| Deployment | 15% | Docker Compose + Postgres trên Ubuntu, live URL qua Traefik `<tên>.vaic.matbao.ai`, seed 1 lệnh, README đầy đủ |
| Feasibility | 15% | Human review mọi semantic mutation, fixture demo tự chủ, pilot plan 3 tháng với 1 AIV program |
| Startup potential | 15% | Chỉ nêu ở pitch (1 slide: buyer, adoption path, giả thuyết giá trị đo được cho nonprofit/volunteer org) — **không build** |

Điểm differentiation trước judge: **evidence & eval harness** — thứ đa số đội 48h không có
(nguyên tắc "không nợ gate" của 48-Hour Delivery Plan).

## 3. Persona & bài toán (LOCKED — không bàn lại trong 48h)

| Trường | Giá trị khóa |
|---|---|
| Persona duy nhất (CP1) | **Program / Operations Lead** |
| Workflow duy nhất | **Chuẩn bị weekly cross-team sync** |
| Pain | Tái tạo thủ công bức tranh xuyên team từ update rời rạc, không chuẩn format (FACT từ brief) |
| Metric chính | **Evidence-grounded operational fact coverage** trên fixture khóa |
| Baseline | Cùng người, cùng fixture pack, làm tay — đo thời gian & sai sót |
| Authority | Demo-scoped, human-confirmed state only — không claim source-of-truth toàn AIV |

Persona khác (volunteer, volunteer mới, leadership) = **vision ở pitch**, không phải surface MVP.

## 4. Sản phẩm là gì (one-liner nội bộ)

> AIV Nexus là **human-confirmed operational state compiler**: nhận update/meeting note
> dạng text tự do → AI trích xuất claim có bằng chứng → người duyệt → state có version +
> provenance → render **Weekly Operations Pulse** có citation, tách riêng phần chưa xác nhận.

Kiến trúc khóa: `DETERMINISTIC_WORKFLOW_WITH_STRUCTURED_LLM_NODES` — đúng 2 LLM node,
không router/agent loop/semantic search trên critical path.

## 5. Feature MVP — P0 (bắt buộc trước Checkpoint 2)

Pitch theo 3 luồng quen thuộc; ruột là 7 surface S1–S7 và REQ đã lock.

### F-A. AI Update Inbox — surface S1 (Intake) + S2 (Extraction Review)

| Khả năng | REQ |
|---|---|
| Import fixture pack có version + content hash → `RawSourceEvent` **immutable** | REQ-001, REQ-002 |
| LLM Node 1 extract typed claims (status / task / owner / deadline / blocker / dependency / decision) kèm evidence span; field thiếu = `unknown`, **không suy diễn** | REQ-003, REQ-004, REQ-007 |
| Review side-by-side (source ↔ claim, highlight span): **Confirm / Correct / Reject / Needs-clarification**; mỗi action = append-only `ReviewEvent`; AI output khởi đầu `PROPOSED` | REQ-005, REQ-006 |
| Re-import cùng fixture version → idempotent no-op | REQ-015 |

### F-B. Operations Pulse & Blocker Radar — surface S3 (Assessment) + S4 (Clarification) + S5 (Current State) + S6 (Pulse)

| Khả năng | REQ |
|---|---|
| LLM Node 2: `BlockerCandidate` (chỉ là candidate cho tới khi người xác nhận) + `ConflictFinding` với 3 kết cục `SUPERSEDED / DIFFERENT_SCOPE / UNRESOLVED` — tách `DerivedAssessment` khỏi `ObservedClaim` | REQ-008, REQ-009, REQ-010 |
| **Clarification loop in-app (S4):** AI draft câu hỏi → người sửa → gửi in-app (**simulated inbox** — không messaging thật, xem §8) → capture response (state chưa đổi) → **human approve mới apply** | REQ-011, REQ-012 |
| Projection deterministic `ConfirmedOperationalState`: `state_version` + provenance trỏ về claim/event | REQ-012, REQ-019 |
| **Weekly Operations Pulse** render deterministic từ confirmed state ONLY, 3 section: confirmed facts (citation click về span) · unresolved · next review actions. **Không LLM viết Pulse cuối.** Retrieval/summary/chat history không bao giờ là authoritative state | REQ-013, REQ-014, REQ-019 |

Ghi chú UI trạng thái người dùng: chỉ 3 nhãn `Confirmed` / `Needs review` / `Needs clarification`.

### F-C. Evidence & Evaluation — surface S7 (Metric strip)

| Khả năng | REQ |
|---|---|
| Eval harness chạy EVAL-001..010, xuất coverage, unsupported rate, abstention, interactions, elapsed | REQ-018 |
| **Abstention P0:** câu hỏi unanswerable trong fixture trả `INSUFFICIENT_EVIDENCE` — đây là success condition đã lock (MET-003 = 100%), đo qua harness + structured state query; **không phụ thuộc UI Memory Search (P1)** | REQ-016 |
| Golden scenario 14 bước chạy end-to-end <3', không sửa DB tay | REQ-017 |
| UI strip có thể giản lược: mở file export JSON/HTML cũng đạt — dashboard đẹp không được chặn deploy | — |

### F-D. Nền tảng deploy & compliance

| Khả năng | REQ / nguồn |
|---|---|
| Postgres + Docker Compose, seed/reset 1 lệnh (reset **không public ra ngoài**), health check, persistent volume | REQ-020 |
| Live URL qua Traefik `/run/preview-routes/` host `<tên>.vaic.matbao.ai`; critical path không phụ thuộc live API ngoài FPT inference | REQ-020 |
| Repo public sạch key (checklist `01_COMPLIANCE/PUBLIC_REPO_SAFETY_CHECKLIST.md`), log không lộ key/raw text nhạy cảm | Compliance |
| Audit log: mỗi import, review event, clarification, apply, pulse generate đều truy vết được | REQ-006, REQ-012 |
| AI collaboration log (template `01_COMPLIANCE/`) cập nhật xuyên suốt | Bài nộp bắt buộc |

### Ma trận truy vết REQ → feature (kín 001–020)

| REQ | 001 | 002 | 003 | 004 | 005 | 006 | 007 | 008 | 009 | 010 | 011 | 012 | 013 | 014 | 015 | 016 | 017 | 018 | 019 | 020 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Feature | A | A | A | A | A | A | A | B | B | B | B | B | B | B | A | **C** | C | C | B | D |

## 6. Scope bậc P1 — Backup demo (Slice 3–4, **cắt đầu tiên** khi trễ)

1. **Memory Search v0 (UI)** = structured state query + decision history
   (`decision.read_history`): "deadline X đổi khi nào, ai quyết?" → chain `DecisionVersion`
   + citation; câu không có evidence → `INSUFFICIENT_EVIDENCE` hiển thị live.
   **Không vector/semantic search** (non-goal 9). Đây là cách hợp lệ hóa luồng
   "Memory Search" trong pitch mà không vỡ lock. *(Lưu ý: năng lực abstention đã ở P0/F-C —
   P1 chỉ là UI query tương tác.)*
2. **Before/after Pulse diff** — artifact đã persist sẵn, chỉ thêm UI so sánh;
   giá trị demo cao/chi phí thấp → ưu tiên trước Memory Search UI.
3. **Duplicate import demo sống** — bấm import lại trước judge, count không đổi
   (logic idempotent đã là P0; đây chỉ là bước trình diễn).

Thứ tự làm P1: **diff → duplicate demo → Memory Search UI** (theo chi phí/giá trị).

## 7. Scope bậc P2 — chỉ khi 10 rehearsal đã đạt

- Polish UI theo `docs/UI-INTEGRATION-PLAN.md` (TailAdmin port + token layer, ~5–6h) —
  **chạy song song bởi UX, không nằm critical path**; cut line "UI đẹp" ngay từ Slice 1.
- Free-paste update (ngoài fixture) qua cùng pipeline — demo "thật" hơn nhưng thêm
  rủi ro model trước judge; chỉ bật nếu prompt đã freeze và ổn định.

## 8. Out of scope (non-goals đã lock — chặn scope creep tại chỗ)

18 mục trong `05_SOLUTION_PACK/14_NON_GOALS.md`. Nổi bật, kèm 2 làm rõ ngữ nghĩa:

- Live integration (Gmail/Slack/Teams/Zalo/Notion/Asana) · autonomous action (escalate,
  message, đổi deadline, giao việc) · RBAC/multi-tenant production · predictive blocker ·
  knowledge graph · chatbot open-ended · multimodal · semantic search critical path ·
  LLM viết Pulse cuối · multi-persona · auto-resolve conflict · auto-confirm fact ·
  claim production accuracy/ROI/impact toàn AIV.
- **"Gửi clarification in-app" = simulated inbox trong demo** (không có user thứ hai thật,
  không delivery ngoài app) — nói rõ với judge, không claim messaging.
- **"Human review mọi mutation"** hiểu chính xác là: mọi **semantic mutation vào confirmed
  state** cần approve; import raw source và append audit event không cần (đã đúng manifest
  `requires_approval` per capability).

## 9. Delta giữa Context doc (Perplexity) và Lock — cần team chốt tại kickoff

Context doc `docs/VAIC/Context tổng hợp…` viết trước/độc lập với solution lock; 5 điểm lệch:

| # | Context doc | Lock | Đề xuất PRD |
|---|---|---|---|
| 1 | Memory Search là 1 trong "3 luồng buộc phải hoàn thành"; DoD "trả lời ≥5 câu hỏi" | Search/history **backup-only**; abstention là success condition | Abstention = P0 (harness); Memory Search UI = P1. Muốn nâng P0 → CR mở lock |
| 2 | Blocker cấp `High / At Risk / Watch`, rule stale >3 ngày, "team chưa update" | `BlockerCandidate` + human confirm; **không có taxonomy/threshold chính thức từ AIV** | **Không đưa risk taxonomy vào CP1** (kể cả deterministic) — nó là logic sản phẩm mới, biến thiếu-dữ-liệu thành nhận định. UI chỉ hiển thị dữ kiện: deadline, `last confirmed update at…`. Muốn thêm → CR |
| 3 | 5 nhóm persona | 1 persona CP1 | Pitch nêu 5 · demo 1 |
| 4 | "Dán update" tự do là input chính | Fixture pack versioned là critical path | Fixture = P0 · free-paste = P2 |
| 5 | RAG / evidence Q&A là luồng chính | 2 LLM node, không semantic retrieval | Q&A = structured query P1 |

## 10. Definition of Done — Checkpoint 2 (product) 

- [ ] Live URL mở được từ mạng ngoài; repo GitHub public, sạch key; seed 1 lệnh.
- [ ] Golden scenario 14 bước (import → extract → confirm/correct/clarify → assess →
      clarification loop → projection update → cited Pulse → metric) chạy end-to-end,
      không sửa DB tay.
- [ ] Pulse: mọi fact có citation; unresolved tách section riêng; **0 unsupported fact**
      (EVAL-009); fact được correct/clarify **nhìn thấy đổi** giữa 2 bản Pulse.
- [ ] ≥1 `BlockerCandidate` liên team hiển thị đúng badge candidate + supporting claims.
- [ ] Clarification loop đủ 3 bước (draft-edit-send / response / approve-apply),
      state_version chỉ tăng sau approve.
- [ ] Eval report EVAL-001..010 xuất được; abstention case trả `INSUFFICIENT_EVIDENCE`.
- [ ] **FPT inference gọi thật ít nhất 1 lần có bằng chứng (request log/trace) trong demo**;
      cached fallback chỉ dùng khi model lỗi live, **bắt buộc badge "DEMO FALLBACK"**,
      gắn đúng fixture+prompt version, và **không được tính vào metric chính**.
- [ ] Audit log truy vết được: import → extraction → từng review event → clarification →
      apply → pulse generate (đủ để judge xem provenance bất kỳ fact nào).
- [ ] README (architecture, setup, env vars, demo flow, pilot plan) + AI collaboration log;
      pitch không claim vượt lock (prohibited claims — PACK:13).

### Release checklist (vận hành — tách khỏi product DoD)

- [ ] 10/10 rehearsal golden scenario, median <3:00; quay backup recording ngay lần chạy
      tốt đầu tiên.
- [ ] Freeze: fixture h36 → prompt h40 → code trước demo ≥2h.
- [ ] Metric release gate (success conditions đã lock): coverage **≥90%** · MET-001
      unsupported **= 0%** · MET-003 abstention **= 100%** · end-to-end **<3'**.
      Nếu coverage <90%: sửa theo error taxonomy; vẫn thiếu → **báo số thật**, không nới
      ground truth.
- [ ] Đồng hồ <3' đo từ click Import (bước 1) đến mở metric strip (bước 13) — theo
      golden scenario script; công thức các metric theo `05_SOLUTION_PACK/11_EVALUATION_SPEC.md`.

*Quan hệ mã số: `EVAL-001..010` = ca kiểm thử; `MET-001..012` = chỉ số đo; release gate =
4 success conditions trong manifest ở trên.*

## 11. Timeline — khớp 48-Hour Delivery Plan (5 slice, gate bắt buộc)

| Slice | Giờ | Nội dung chính | Exit gate |
|---|---|---|---|
| 0 — Contract closure | h0–4 | Duyệt review packs, khóa fixture schema + eval ID, chia port, repo skeleton | Audit 0 RED; `READY_FOR_TASK_BREAKDOWN` |
| 1 — Thin skeleton | h4–14 | End-to-end với **extraction stub** (trả ground-truth), store + events + projection + Pulse khung | 1 run e2e bằng fixture v1, không sửa DB tay |
| 2 — AI critical path | h14–26 | LLM Node 1 thật, Node 2 + matcher, clarification loop | EVAL-001..005 pass dev split; fallback generator chạy |
| 3 — Reliability & eval | h26–36 | Idempotency đủ 4 case, harness đủ MET, manual baseline đo thật, holdout freeze | Full eval run ghi nhận; EVID-BASELINE có số thật |
| 4 — Demo hardening | h36–48 | UI chốt, reset/replay, 10 rehearsal, Traefik route, pitch, freeze | 10/10 <3:00; EVID pack + backup recording |

Trễ = **cắt scope theo cut line, không cắt gate**. P1 cắt trước (thứ tự §6 đảo ngược),
rồi tới polish; không bao giờ cắt evidence/eval.

## 12. Rủi ro chính & đối sách

| # | Rủi ro | Đối sách |
|---|---|---|
| 1 | FPT inference chập chờn / hết credit / **output sai schema** | Retry 1 lần → `PROCESSING_FAILED` scoped (đã lock trong manifest failure_injection); cached fallback có badge; dev dùng cache, gọi thật khi rehearsal |
| 2 | 6 người chung rate limit AI CLI | Slice 2 (h14–26) ưu tiên AI engineer; người khác tránh agent nặng song song |
| 3 | Manifest DRAFT chưa được duyệt khi vào giờ thi | Pin "PROPOSED-frozen", code theo proposal, đổi sau = CR (fallback Slice 0) |
| 4 | Team kéo scope theo context doc (Memory Search P0, risk taxonomy) | Chốt PRD này tại kickoff; delta table §9 là điểm quyết định duy nhất |
| 5 | UI port TailAdmin ăn giờ critical path | Track song song (UX), cut line "UI đẹp" từ Slice 1; 7 surface thô là đủ demo |
| 6 | **Merge/integration muộn, contract drift** (6 người chung working tree) | Contract-first từ Slice 0 (CAP-*, schema); branch theo workstream; merge về main qua 1 người; `git status` trước commit |
| 7 | **Seed/reset không deterministic → demo reset hỏng** | Seed từ fixture version + hash; rehearsal luôn bắt đầu bằng reset; CAP-020 reset <10s |
| 8 | **Deploy chỉ lỗi lúc lên Traefik** (port, TLS, env, secrets) | Lên live URL sớm ngay Slice 1 skeleton (trước Checkpoint 2 nhiều giờ), không đợi Slice 4 |
| 9 | Giờ cuối bị pitch/video/README nuốt | Slide + video script làm song song từ Slice 3 (UX/Lead), README viết dần theo slice |
| 10 | Không ai có quyền cắt scope lúc khủng hoảng | Lead = người duy nhất quyết cut line + freeze main (đã ghi trong delivery plan) |

## 13. Câu hỏi mở (chốt tại kickoff, ≤15')

1. Duyệt delta table §9 (đặc biệt #1 Memory Search và #2 risk taxonomy) — giữ theo lock?
2. BA/Lead duyệt `solution_manifest.yaml` DRAFT → chốt, hay pin PROPOSED-frozen?
3. Ai own slide/video từ Slice 3? (đề xuất: Tú + Nam)
4. Dải port & tên host Traefik (`aivnexus.vaic.matbao.ai`?) — chốt ở Slice 0.
