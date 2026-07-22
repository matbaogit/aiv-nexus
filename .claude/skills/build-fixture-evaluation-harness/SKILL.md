---
name: build-fixture-evaluation-harness
description: Build the seed-story acceptance pack and UAT checklist (12 cases mapped to
  the BTC DoD) used to verify the MVP on the live URL before CP2.
version: 1.3.2
metadata:
  aiv_nexus:
    catalog_id: HARNESS-014
    category: evaluation
    phase: implement-evaluate
    depends_on: []
---

> 🔁 **Viết lại theo CR-011 (17/07 tối).** Bản cũ (EVAL-001..011, MET-001..012, fixture F-01..18, replayable harness code) không còn hiệu lực — thay bằng **acceptance pack + UAT chấm tay trên live URL**. Nguồn chuẩn: `docs/BA/04_seed_data_and_uat.md` + DoD trong `docs/TASKS/00_OVERVIEW.md`.

# Purpose

Chuẩn hóa cách chứng minh chất lượng MVP trong 2 mốc: **acceptance 21:30 tối 18/07** (trước CP2) và **UAT 12 case sáng 19/07** (số thật cho pitch).

# Required Inputs

- `docs/BA/04_seed_data_and_uat.md` (artefact 4 — seed story + UAT, Nam duyệt)
- Bảng DoD trong `docs/TASKS/00_OVERVIEW.md`
- Live URL hoạt động (`aiv-nexus.vaic.matbao.ai`)

# Preconditions

- 4 artefact BA đã được Nam duyệt (schema/định nghĩa blocker đã đóng băng).
- Seed đã nạp; ba màn hình nối API thật (mốc C).

# Acceptance pack (Phượng + Duy Đông soạn, mốc C)

- **6 câu search + expected source** (bảng BA-P0.5): why offline · who owns poster · when raised · what blocking registration · why cap 150 · câu no-data → đúng câu từ chối cố định.
- **3 risk case + expected card**: full external blocker (R01/R02) · capacity blocker · stale task (R04 — seed phải có update >3 ngày tuổi). Non-blocker "em hơi lo" phải **im**.
- **1 case FPT live**: `DEMO_LIVE=1` bypass cache, audit hiện `provider + request_id` (bằng chứng DoD "FPT gọi thật").

# UAT 12 case (BA-P0.6 — chấm pass/fail, mỗi case map ≥1 ô DoD)

Extraction (5): external_dependency · non-blocker "em lo quá" · approval · capacity (có work item/tác động rõ) · thiếu owner/deadline → `null` không đoán. Evidence (1): quote khớp nguyên văn input. Confirm gate (2): draft không hiện Pulse · confirmed hiện. Radar (2): 1 dependency chặn 2 task → High · stale >3 ngày → Watch. Search (2): có evidence → answer + source · không evidence → từ chối.

# Invariants

- Chấm trên **live URL** (không localhost) — trùng môi trường judge chấm.
- Kết quả ghi bảng pass/fail kèm timestamp + commit SHA; số lên slide chỉ lấy từ bảng này (không claim % nếu số không ủng hộ).
- Mọi lần fail → fix → chấm lại case đó + case liền kề (regression tay tối thiểu).

# Procedure

1. Phượng hoàn thành `docs/BA/04_seed_data_and_uat.md` (artefact 4, Nam duyệt).
2. Mốc C: chạy thử acceptance pack trên môi trường dev — lệch expected thì sửa seed/prompt/rule NGAY, đừng đợi tối.
3. 21:30: Nam + Phượng chấm acceptance trên live URL, tick từng ô DoD (bảng trong `docs/TASKS/00_OVERVIEW.md`).
4. Sáng 19/07: Phượng chạy đủ UAT 12, ghi bảng kết quả vào `docs/BA/UAT_RESULT.md` — đây là bằng chứng chất lượng nộp kèm.

# Required Artifacts

- Acceptance pack (6 câu search + 3 risk case + 1 case FPT live, kèm expected)
- `docs/BA/UAT_RESULT.md` (bảng pass/fail 12 case, timestamp + commit SHA)

# Verification

Chấm tay trên **live URL** theo đúng bảng DoD; mỗi ô tick phải chỉ được vào bằng chứng (screenshot/audit log/bảng UAT). Không có harness code tự động ở scope này — bảng kết quả là bằng chứng.

# Exit Criteria

- Acceptance: 13 ô DoD tick đủ trước 22:30 tối 18/07.
- UAT: 12/12 có kết quả ghi nhận (kể cả fail — số thật) trước khi nộp 11:00.
