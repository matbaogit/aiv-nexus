> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-10 — Fixture Pack v1 (19 file + ground truth)

**Owner:** Phượng · **Phase:** P0, mốc M1 ≤ h6 — **critical path số 1 của cả dự án** · **Ref:** WS-01 · BA-D-005/008/011 · CR-003

## Mục tiêu
Bộ dữ liệu synthetic tiếng Việt thuần + ground truth — nguồn cho demo, eval, baseline. Không có nó, không gì chạy được.

## Cấu trúc
```
fixtures/v1/
  manifest.yaml        # danh sách file + checksum + reporting_period{start,end} + định nghĩa blocker (BA-D-005)
  sources/F-01..F-18.md + F-NEG-01.md     # 19 file: weekly update / meeting note / conversation
  ground_truth/claims.json · assessments.json · conflicts.json · pulse_assertions.json · golden_script.yaml
```

## Nội dung bắt buộc (đúng 19 file)
- F-01..F-14: theo file 05 §2 (đủ progress/owner/deadline · thiếu field · blocker ngầm · non-blocker ·  conflict 3 kiểu · correction · duplicate · query · forbidden fact · golden E2E · noise/ngày tương đối · simulated response).
- **F-15** quá hạn (poster, hạn 14/7) · **F-16** sắp-tới-hạn-mà-im (đặt địa điểm, hạn 20/7, nhắc cuối 11/7 — nguồn PHẢI ghi deadline) · **F-17** một thứ chặn ≥2 việc (danh sách khách mời) · **F-18** "em chưa làm vì bận việc khác" (có deadline → candidate) · **F-NEG-01** deadline còn xa (30/8), im lâu → máy phải IM.
- Nhân vật **decision-maker** (vd trưởng ban điều hành) xuất hiện trong ≥1 meeting note với 1 câu quyết định (không có → claim DECISION không test được, BA-D-011).
- Tình huống volunteer không phản hồi; 2 team trùng tên "workshop"; ngày ghi TRONG nội dung nguồn (rule engine đọc ngày này).

## Định nghĩa blocker ghi vào manifest (BA-D-005 đã chốt)
Phải có deadline · chặn một phần = chặn · lưới rộng (bỏ vế "do bên khác") · non-blocker: than phiền/lo lắng/rủi ro chưa chặn/không căn cứ câu chữ.

## Quy trình ký (BA-D-008 — 2 mốc riêng)
1. Danh mục tình huống: đã duyệt 17/07. 2. **Nội dung thật: Phượng đọc + ký từng file → mốc M1** — sau M1 fixture **FREEZE** (đổi = bump `fixture_version` v2, cache invalid theo).

## Acceptance
- 19 file khớp manifest checksum; mọi F-* có entry ground truth tương ứng; `pulse_assertions.json` assert 4 mục + 3 dòng rule engine + negative im.
- Pitch nói *"dữ liệu mẫu tiếng Việt"* — KHÔNG nói "chạy được trên dữ liệu thật" (hệ quả tiếng Việt thuần, BA-D-008).

## DoD
M1 công bố cho Lead (mở cửa sổ baseline Lâm); import chạy sạch; EVAL harness đọc được toàn bộ ground truth.
