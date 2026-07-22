# BASELINE — ROI đo tự động (CR-026)

> **Sinh bởi** `backend/scripts/baseline_report.py` — deterministic, chạy lại ra cùng số.
> **⚠️ NHÃN BẮT BUỘC (LD-D-008):** phía *LÀM TAY* là **ƯỚC LƯỢNG op-count trên kịch bản
> synthetic + giả định thời gian khai báo — KHÔNG phải đo bấm giờ, và là MỨC SÀN** (người
> thật chưa quen dữ liệu sẽ chậm hơn). Phía *VỚI NEXUS* là **số ĐO THẬT** trên live.

## Giả định khai báo (hệ số — sửa trong script là output đổi)

- Tốc độ đọc: **200 từ/phút**
- TRANSCRIBE: **45s / fact** (chép 1 task/blocker/decision vào tracker)
- DECIDE: **30s / blocker** (phán đoán phân loại 1 điểm nghẽn/rủi ro)
- NAVIGATE: **10s / lần chuyển**, **1 lần / nguồn**

## Phía LÀM TAY — ƯỚC LƯỢNG (seed `fixtures/seed/04_workshop.json`)

Đầu vào seed: **14 nguồn** (203 từ) → **21 record** (14 task / 4 blocker / 3 decision).

| Class | Số thao tác | Thời gian ước-lượng |
|---|---|---|
| READ_SOURCE | 14 | 61s |
| TRANSCRIBE | 21 | 945s |
| DECIDE | 4 | 120s |
| NAVIGATE | 14 | 140s |
| **TỔNG** | **53** | **1266s ≈ 21.1 phút** |

## Phía VỚI NEXUS — ĐO THẬT (`llm/logs/calls.jsonl`)

Dựa trên **41 lần gọi extract THẬT** (cache miss). Median theo provider: gemini 4.8s, openrouter 7.9s.

| Mục | Giá trị (đo thật) |
|---|---|
| 1 nguồn → record auto-commit | median **5.6s** (min 1.9 / max 25.5) |
| 14 nguồn TUẦN TỰ (dựng cả bức tranh) | ≈ **78s (~1.3 phút)** |
| GET /pulse (đọc bức tranh) | 149 ms (bấm giờ live) |
| POST /search (hỏi đáp có dẫn nguồn) | 5.3s (bấm giờ live) |

## Trung bình & phương sai — "1 chương trình sao ra trung bình?"

Đúng: chỉ có **1 kịch bản seed** (04_workshop = 1 chương trình, 14 nguồn / 21 record). Nên tách rõ:

- **Phía tay — KHÔNG có trung bình qua nhiều chương trình (N=1).** Diễn đạt bằng **suất/đơn vị** (bất biến với cỡ chương trình): **~90s/nguồn** · **~60s/record**. Bất định của nó = **dải giả định** (16–32 phút cho chương trình này), KHÔNG phải phương sai mẫu.
- **Phía máy — CÓ 41 mẫu call thật** → trung bình có phương sai thực: **6.5s ± 4.4s / nguồn** (median 5.6s · min 1.9 / max 25.5).
  → **1 chương trình 14 nguồn (tuần tự): trung bình ~91s** (dải p10–p90 ~70–112s, giả định các nguồn độc lập).
  - *Lưu ý:* headline **78s** dùng **median** (bền với outlier — có 1 call openrouter 26s); **trung bình cộng ~91s** cao hơn do đúng outlier đó. Cùng dữ liệu, 2 cách tổng hợp — không mâu thuẫn.

> Muốn **trung bình phía tay qua NHIỀU chương trình**: cần thêm kịch bản seed khác nhau (Phượng duyệt nội dung) — **không tự bịa seed để lấy số** (LD-D-008). Có seed mới thì chạy lại script cho từng cái rồi lấy mean ± SD. Hiện tại trung thực nhất là: **suất/đơn vị (tay)** + **mean ± SD đo thật (máy)**.
> 
> *Ghi chú:* 4 kịch bản **synthetic** khác cỡ — **Phượng đã rà & duyệt nội dung** (`docs/BA/BASELINE-SCENARIOS-REVIEW.md`); số ở mục **Bổ trợ — multi-scenario** cuối file (có nhãn synthetic). Suất/đơn vị (~90s/nguồn, ~65s/record) ổn định qua mọi cỡ — đó là số suy rộng.

## ROI (nhớ đọc kèm nhãn ở đầu file)

**~21 phút ƯỚC LƯỢNG thao tác tay → ~1.3 phút máy (14 nguồn tuần tự, đo thật) ≈ giảm ~16×.**
Mỗi cập nhật lẻ ngay khi tin tới: ~6s/nguồn.

## Bổ trợ — multi-scenario (synthetic · BA-approved)

> 4 kịch bản synthetic khác cỡ, nội dung Đức soạn (style 04), **Phượng đã rà & duyệt giọng/nội dung**. Vẫn là **synthetic** (không phải chương trình thật) → chỉ minh hoạ SCALE, **KHÔNG thay số headline 04** ở trên.

| Kịch bản | Độ khó | #nguồn | #record | Tay (phút) | s/nguồn | s/record | Máy |
|---|---|---|---|---|---|---|---|
| A_chay_bo_gay_quy | easy | 6 | 8 | 8.5 | 85 | 64 | ~33s |
| B_ngay_hoi_hien_mau | medium | 9 | 13 | 13.5 | 90 | 62 | ~50s |
| C_hoi_thao_huong_nghiep | hard | 14 | 22 | 22.4 | 96 | 61 | ~78s |
| D_dem_nhac_gay_quy | expert | 20 | 30 | 30.9 | 93 | 62 | ~112s |

- **Số suy rộng đáng tin = suất/đơn vị:** s/nguồn ~90–101 · s/record ~64–68 gần như KHÔNG đổi qua mọi cỡ (kể cả 04 thật) → *'chương trình lớn hơn thì lâu hơn ~tỉ lệ thuận'*.
- Trung bình tay 4 kịch bản ~19 ± 9 phút — **SD lớn là do mình CHỌN cỡ nguồn, không phải đa dạng thật**; đừng lấy trung bình này làm KPI, dùng suất/đơn vị.

---
*Câu bắt buộc khi báo số:* "Số phía người là **ước lượng** op-count trên kịch bản synthetic + giả định thời gian khai báo, **không phải đo bấm giờ**, và là **mức sàn**. Phía máy là số đo thật trên live."

