> ⚠️ **CUT theo CR-011 (17/07 tối)** — spec dưới KHÔNG còn hiệu lực, xem Δ trong [00_INDEX.md](00_INDEX.md).

# FEAT-04 — Blocker/Conflict Assessment (LLM Node 2 + matcher)

**Owner:** Duy Đông (Node 2) + Đức (conflict matcher) · **Phase:** P2 · **Ref:** WS-06 · CAP-005/008/012 · EVAL-003/004/005 · F-03..07, F-18 · demo bước 6

## Mục tiêu
Node 2 đánh giá blocker candidate (kể cả blocker ngầm trong hội thoại) + draft câu clarification. Matcher deterministic phát hiện conflict giữa các claim. Cả hai chỉ tạo ỨNG VIÊN.

## API
- `POST /api/v1/assessments/run {scope: extraction_run_id}` → `{assessment_run_id}` (idempotent theo run + prompt_version; đọc kết quả qua `GET /assessments`)
- `POST /api/v1/conflicts/{id}/resolve {outcome, actor, expected_state_version}` (CAP-008, cùng cơ chế event FEAT-03)

## Data
`DerivedAssessment(id, kind=BLOCKER_CANDIDATE, evidence_claim_ids[], uncertainty, rationale_short, status: CANDIDATE→CONFIRMED_BY_HUMAN|REJECTED)`
`Conflict(id, claim_ids[], field, outcome: SUPERSEDED|DIFFERENT_SCOPE|UNRESOLVED)`

## Luật nghiệp vụ (BA-D-005 — đã chốt, không tranh luận lại)
- **Phải có deadline mới block được**; thiếu deadline → "cần làm rõ", không phải blocker.
- **Chặn một phần = chặn** (nhị phân). **Lưới rộng**: ca "em chưa làm vì bận việc khác" (F-18) → PHẢI thành candidate chờ duyệt.
- Non-blocker: than phiền, lo lắng chung, rủi ro chưa chặn việc, không có căn cứ câu chữ trong nguồn (F-04).
- Blocker confirmed vẫn là **inference** (BA-D-006) — không bao giờ vào mục "Thông tin đã xác nhận".

## Conflict matcher (deterministic, không AI)
- Cùng entity + cùng field + giá trị khác → conflict. 3 nhánh: nguồn sau thẩm quyền hơn → SUPERSEDED (F-05); cùng tên khác scope → DIFFERENT_SCOPE, không merge, 2 item (F-06); không đủ căn cứ → UNRESOLVED, nằm ngoài confirmed (F-07).
- Conflicting claims **được bảo tồn, không bao giờ merge ngầm**.

## Acceptance
| Kiểm | Bằng |
|---|---|
| F-03 blocker ngầm → candidate có evidence_claim_ids | EVAL-003 |
| F-04 ≥2 non-blocker/1 blocker thật → không false positive | EVAL-004 |
| F-05/06/07 → đúng 3 nhánh outcome + projection đúng | EVAL-005 |
| F-18 "em bận" (có deadline) → candidate | EVAL-004 mở rộng |

## DoD
EVAL-003/004/005 pass từ harness; uncertainty hiện trên UI S3; Node 2 fail → demo fallback cached (badge) hoặc reviewer tự đánh giá tay (vẫn hợp lệ — human fields).
