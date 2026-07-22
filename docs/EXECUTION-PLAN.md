# Kế hoạch thực thi — AIV Nexus (VAIC 2026)

> ⚠️ **SUPERSEDED (CR-011, 17/07 tối)** — thay bằng task board [`docs/TASKS/00_OVERVIEW.md`](TASKS/00_OVERVIEW.md) (mốc A–E) + scope [`docs/VAIC/MVP.md`](VAIC/MVP.md). CR log: [`docs/VAIC/CR.md`](VAIC/CR.md). Giữ để tham khảo; khi vênh → TASKS/MVP thắng.
> **Nguồn (cũ):** PRD (scope P0/P1/P2 + DoD), 48-Hour Delivery Plan (5 slice — dùng làm
> **gate logic**, bỏ mốc h0–h48 vì lệch calendar), Workstream Plan WS-00..14.
> **Review:** đã qua 1 vòng codex (GPT-5.6) 17/07 — rebalance tải, đảo thứ tự smoke
> test/fixture/holdout, thêm go/no-go 14:00.

## 0. Mốc cứng (calendar là chuẩn, không phải h0–h48)

| Mốc | Thời điểm | Còn lại (từ 17/07 15:30) | Phải có |
|---|---|--:|---|
| **CP1** | 18/07 · 11:00 | ~19.5h | Tên dự án, track, mô tả giải pháp, hướng tiếp cận |
| **CP2** | 18/07 · 23:00 | ~31.5h | **Live URL + GitHub public** |
| **Nộp bài** | 19/07 · 11:00 | ~43.5h | Slide, video ≤5', repo, URL, description, AI collaboration log |

Nguyên tắc xuyên suốt: **trễ = cắt scope theo cut line, không cắt gate/evidence; và không
cắt giấc ngủ cả đội.** Nam là người duy nhất có quyền cắt scope + freeze main.

## 1. Phân vai (đã rebalance để gỡ bottleneck Đức/Lâm)

| Người | Vai | WS sở hữu | Ghi chú |
|---|---|---|---|
| **Nam** (Lead) | Điều phối, pitch | WS-00, WS-12 (điều phối), **gác merge main**, CP1/CP2 submission | Merge gate chuyển từ Đức sang Nam |
| **Phượng** (BA) | Nghiệp vụ, data | WS-00, WS-01 (fixture + ground truth), manual baseline, dữ liệu cho WS-10, UAT | Viết expected outputs EVAL cùng Đông từ Slice 0 |
| **Đông** (AI) | 2 LLM node | WS-04 (Node 1), WS-06 (Node 2), eval spec + metric WS-10 | FPT smoke test ngay chiều nay |
| **Lâm** (BE-data) | Domain core | WS-02 → WS-05 → WS-08 → **WS-09 core renderer** | Chuỗi tuần tự — schema/API contract phải xong trước 02:00 |
| **Đức** (BE-infra) | Integration/deploy | Repo/CI/Docker/Traefik, WS-03, WS-07 (backend), WS-12 (kỹ thuật) | **Bỏ WS-09, WS-10, gác merge** để hết quá tải; viết deploy runbook + chỉ định Lâm là backup deploy |
| **Tú** (FE) | UI + media | WS-11 (7 surface), WS-07 (UI), capture EVID, deck/video từ phase CP2 | Build trên contract JSON khóa, không đợi backend |

Single-point-of-failure còn lại: Đông (AI). Giảm nhẹ bằng: contract + expected outputs viết
trước, cached fallback generator từ WS-04, Node 2 có fallback thu hẹp (chỉ blocker F-03).

## 2. ĐIỂM CẦN CHỐT — kickoff ≤30' chiều nay

Kickoff **không chặn tay chân**: trong lúc họp, Đức dựng repo skeleton, Đông smoke test FPT,
Tú kiểm tra quyền GitHub — đây là việc đúng với mọi kịch bản chốt.

| # | Điểm chốt | Người quyết | Default nếu không chốt kịp (pin PROPOSED-frozen, đổi sau = CR) |
|---|---|---|---|
| C1 | Delta table PRD §9 (Memory Search = P1, **không** risk taxonomy CP1) | Cả team, Nam chốt | Theo PRD |
| C2 | `solution_manifest.yaml` DRAFT → duyệt | Phượng + Nam | Pin PROPOSED-frozen |
| C3 | Stack BE + DB (LD-D-006) | Lâm + Nam | **Python/FastAPI + Postgres 16, SQL thuần** — đã chốt theo [ARCH.md](ARCH.md); schema viết mới từ file 03 (`aiv-nexus_deledted` đã bị xóa); gỡ `pg`/`migrate.ts` khỏi package.json tại commit tái cấu trúc |
| C4 | FE stack | Tú + Nam | **Next.js 16 App Router**, dời vào `frontend/` 1 commit đầu Slice 0; gọi BE qua rewrites proxy (xem ARCH.md §1–2) |
| C5 | Model FPT + structured output | Đông | JSON mode + zod validate + retry 1 → PROCESSING_FAILED |
| C6 | Port + hostname Traefik | Nam | Port 3050 (package.json), host `aivnexus.vaic.matbao.ai` |
| C7 | BA-D-001..012 | Phượng | Theo `09_BA_REVIEW_PACK.md` |
| C8 | LD-D-001..007 | Nam | Theo `10_LEAD_REVIEW_PACK.md` |
| C9 | Quyền cắt scope + freeze main = Nam duy nhất | Nam | — |
| C10 | Git: branch `ws-XX-*`, **Nam gác merge**, `git status` trước commit (tree chung) | Nam | — |
| C11 | Đọc lại guidelines BTC: form nộp CP1 có trường gì, video host ở đâu, yêu cầu license/AI disclosure | Nam | Check trước 20:00 hôm nay |

## 3. PHASE CP1 — nay 15:30 → 18/07 11:00 (~19.5h)

**Mục tiêu phase:** skeleton e2e chạy bằng stub + LLM Node 1 thật + live URL đã lên + CP1 nộp xong.

### 3.1 Slice 0 — Contract closure + de-risk (15:30–19:00 hôm nay)

Chạy song song 3 nhánh ngay từ đầu:

**Nhánh contract (Nam + Phượng):**
- [ ] Kickoff 30': chốt C1..C11
- [ ] WS-00: áp resolution vào file canonical, re-run audit **0 RED**
- [ ] Gate 12 → `READY_FOR_TASK_BREAKDOWN`, nở task Slice 1
- [ ] Chốt **fixture schema** + **2–3 fixture mẫu đại diện** (đủ cho WS-03/04 bắt đầu —
      KHÔNG đợi đủ F-01..F-14)
- [ ] Đông + Phượng: viết **expected outputs cho EVAL-001..005** (eval-first, trước khi code Node 1)

**Nhánh hạ tầng (Đức):**
- [ ] Repo skeleton: Next.js + pg + migrate + docker-compose chạy local
- [ ] CI tối thiểu: lint + build + **secret scan (gitleaks) trên mọi push** — không đợi CP2
- [ ] Deploy runbook 1 trang (env, port, route, reset) + chỉ định Lâm backup deploy

**Nhánh AI de-risk (Đông):**
- [ ] **FPT smoke test NGAY**: credential, model list, JSON mode, latency, rate limit —
      1 call extraction thử trên fixture mẫu. Fail ở đây = biết trước 40h, không phải 3.5h trước CP1
- [ ] Ghi kết quả smoke test vào AI collaboration log (bắt đầu log từ hôm nay)

**Exit gate Slice 0:** audit 0 RED · fixture schema khóa · FPT smoke pass · repo build xanh.

### 3.2 Slice 1 — Thin vertical skeleton (19:00 → 07:00, có ca ngủ)

- [ ] WS-02: schema 12 object + event store append-only + seed/reset 1 lệnh (Lâm)
- [ ] WS-03: import + hash + idempotency + span validator — đủ 4 case ok/duplicate/unsupported/corrupt (Đức)
- [ ] WS-04 **stub**: extraction trả ground-truth claims, **đúng schema JSON của node thật** (Đông, trước ca ngủ)
- [ ] WS-05: review state machine transition core (Lâm, sau WS-02)
- [ ] WS-08: projection cơ bản + state_version (Lâm, sau WS-05)
- [ ] WS-09 khung: Pulse renderer 3 section (Lâm — core; Tú render)
- [ ] WS-11: UI 7 surface mock theo contract, nối API dần (Tú)
- [ ] WS-01 hoàn tất: fixture v1 đủ F-01..F-14 + ground truth + manifest hash, harness load OK (Phượng)
- [ ] **Freeze dev/holdout split + manifest hash NGAY khi WS-01 xong — trước mọi lần đo EVAL chính thức** (tránh leakage; đảo lên từ Slice 3)
- [ ] **DEPLOY SỚM**: skeleton lên Traefik, URL mở được từ mạng ngoài, **test bằng cửa sổ ẩn danh** (Đức)
- [ ] **Draft CP1 submission viết TỐI NAY** từ PRD §1–4 + pitch 30s, review trước ca ngủ (Nam viết, Phượng review)

**Ca ngủ đêm 17→18 (có overlap + handoff viết):**
- Ca A ngủ 22:00–02:00: **Đông, Phượng, Tú** (Đông dậy sớm làm Node 1 thật)
- Ca B ngủ 02:00–06:00: **Nam, Lâm, Đức** (điều kiện: Lâm xong schema + API contract trước 02:00; Đức bàn giao deploy status theo runbook)

**Exit gate Slice 1:** 1 run e2e `import → claims(stub) → confirm/correct → projection đổi →
Pulse render` trên fixture v1, không sửa DB tay. **Quay GIF làm proof.**

### 3.3 Slice 2 phần đầu — AI thật (06:00–10:30 sáng 18/07)

- [ ] WS-04 thật: LLM Node 1 gọi FPT, strict schema + retry 1 + cached fallback generator (Đông — ưu tiên rate limit, người khác tránh agent nặng)
- [ ] EVAL-001/002 pass trên dev split (Đông)
- [ ] Swap stub → node thật sau khi EVAL pass; UI không đổi (cùng contract)

### 3.4 CP1 submission (nộp 10:30, deadline 11:00)

- [ ] Rà lại draft đã viết tối qua theo form BTC (C11) → nộp (Nam)

## 4. PHASE CP2 — 18/07 11:00 → 23:00 (12h)

**Mục tiêu phase:** AI critical path đủ (Node 2 + clarification) + full eval run có số thật +
live URL/repo đạt chuẩn CP2.

### 4.1 Slice 2 phần còn lại (11:00–14:00)

- [ ] WS-06: matcher deterministic (Lâm) + LLM Node 2 blocker/conflict + clarification draft (Đông)
- [ ] WS-07: clarification loop đủ 3 bước — draft-edit-send / capture (state KHÔNG đổi) / approve-apply (Đức backend + Tú UI)
- [ ] EVAL-003/004/005 pass dev split; negative test CONS-005 pass (Đông)

### 4.2 ★ GO/NO-GO — 18/07 14:00 (Nam chủ trì, 15')

| Tình huống | Quyết định |
|---|---|
| WS-06/07 qua happy path | Tiếp tục full plan |
| Chưa qua | **Cắt:** Node 2 thu về 1 blocker candidate duy nhất (F-03), conflict để matcher deterministic; 7 surface thu về golden path (surface phụ read-only/placeholder); bỏ toàn bộ P1 |

### 4.3 Slice 3 — Reliability & evaluation (14:00–22:00)

- [ ] WS-10: harness đủ EVAL-001..011 + MET-001..012 + export EVID (Đông metric + Phượng data)
- [ ] Manual baseline đo chính thức: Phượng làm tay trên cùng fixture, bấm giờ, ghi EVID-BASELINE
- [ ] Idempotency/corrupt đủ 4 case + failure states file 03 §5 (Lâm + Đức)
- [ ] WS-11: 7 surface nối API thật, **14 bước golden script click được liên tục** (Tú)
- [ ] Full eval run ghi số thật — mục tiêu **fact coverage ≥90%** (coverage = fact nghiệp vụ
      trên fixture, KHÔNG phải code coverage), MET-001 = 0%; thiếu thì sửa theo error taxonomy,
      vẫn thiếu → **báo số thật, không nới ground truth**

### 4.4 CP2 submission (hoàn tất 22:00, deadline 23:00)

- [ ] Live URL production build trên Traefik: mở từ mạng ngoài, **cửa sổ ẩn danh, HTTPS OK,
      không cần VPN/login**, health check pass (Đức)
- [ ] Seed data tự nạp 1 lệnh trên môi trường live; reset endpoint không public
- [ ] GitHub public: secret scan lần cuối (đã scan liên tục từ Slice 0), README v1
      (arch/setup/env/demo flow), LICENSE, AI collaboration log cập nhật (Nam review + Đức)
- [ ] Xác nhận tài khoản nộp có quyền submit form BTC (Nam — làm trước 20:00, đừng để 22:45)

**Lưu ý WS-13 (P1 — Memory Search UI, diff Pulse, duplicate demo):** **KHÔNG nằm trong
kế hoạch cam kết.** Chỉ mở lại sau khi toàn bộ checklist CP2 ở trên đã tick — và theo thứ tự
diff Pulse → duplicate demo → Memory Search UI.

## 5. SAU CP2 → NỘP BÀI — 23:00 → 19/07 11:00 (Slice 4)

- [ ] Đêm 18→19: ngủ ca bắt buộc, giữ 1–2 người trực hotfix luân phiên
- [ ] **10 rehearsal** golden scenario (mỗi run <3' + reset ≈ 1.5h tổng — giữ đủ 10 vì là exit
      gate đã lock; median <3:00), **quay backup recording NGAY lần chạy tốt đầu tiên**
- [ ] Freeze theo thứ tự: fixture → prompt → code (code freeze trước demo ≥2h)
- [ ] Video demo ≤5' (Tú) — upload sớm, **kiểm tra link xem được bằng tài khoản ngoài**
- [ ] Slide pitch (Nam + Tú): rubric-mapped, 1 slide startup potential (buyer, adoption path,
      giả thuyết giá trị đo được), **không claim vượt lock** (prohibited claims PACK:13)
- [ ] Project description (Phượng); README final + pilot plan; EVID pack đủ theo file 06 §4;
      AI collaboration log chốt
- [ ] Nộp 10:30 — buffer 30'

## 6. Rủi ro riêng của kế hoạch (bổ sung PRD §12)

| # | Rủi ro | Đối sách |
|---|---|---|
| 1 | Khung h0–h48 lệch calendar (nộp ≈ h50) | Đã neo theo 3 mốc calendar; slice = gate logic |
| 2 | Đêm 17→18 là ca nặng nhất | 2 ca ngủ overlap + handoff viết (§3.2); trễ → cắt scope, không cắt ngủ |
| 3 | Stub → node thật đổi hành vi UI | Contract claim JSON khóa từ Slice 0; stub trả đúng schema thật |
| 4 | 6 người chung rate limit AI CLI | 06:00–14:00 ngày 18 (WS-04/06) ưu tiên Đông |
| 5 | Schema cũ 14 bảng lệch domain model 12 object | Timebox đối chiếu 30' (C3); lệch → viết mới |
| 6 | Kiến thức deploy tập trung ở Đức | Runbook 1 trang + Lâm backup (§3.1) |
| 7 | Đông ốm/kẹt = mất cả AI path | Eval-first (expected outputs có trước), cached fallback, Node 2 có phương án thu hẹp |
| 8 | Form nộp BTC có trường bất ngờ | C11 đọc guidelines trước 20:00 hôm nay |

---

### Phụ lục — codex bổ sung gì, giữ/bỏ

**Giữ:** rebalance Đức/Lâm (WS-09→Lâm, WS-10→Đông+Phượng, merge→Nam); FPT smoke test lên
Slice 0; fixture tối thiểu trước WS-03/04; holdout freeze trước lần đo đầu; WS-13 loại khỏi
plan cam kết; draft CP1 viết từ tối; go/no-go 14:00; submission reality checks (ẩn danh,
HTTPS, quyền nộp, link video); secret scan liên tục; deploy runbook + backup owner; 2 ca ngủ
overlap; timebox 30' đánh giá reuse schema cũ; làm rõ coverage = fact coverage.

**Bỏ:** giảm 10 rehearsal xuống 3–5 — không nhận: 10 run ≈ 1.5h là khả thi và "10/10 <3:00"
là exit gate đã lock trong delivery plan; giảm 7 surface — không cắt trước, chỉ cắt qua
go/no-go 14:00 vì 7 surface là demo plan đã lock (S7 vốn được phép là panel trong S6).
