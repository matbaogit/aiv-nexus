# EVID-BASELINE — đo tay seed story (tiêu chí 3: ROI) `[duc→phuong]`

**Mục đích:** số cho slide ROI "X phút thao tác tay → Y giây với Nexus" (PLAN-CHAM-DIEM §3).
**Luật đo (BA-D-010 + CR-023):** Đức đo, 1 LẦN DUY NHẤT, lần đầu đọc seed = lúc bấm giờ.
Đọc nguồn từ `fixtures/seed/` (file thô — đọc như một điều phối viên nhận tin, KHÔNG mở app).
**Deadline cứng: 18:00 18/07** — trễ thì chuyển phương án ước-lượng (ghi rõ "ước lượng trên
kịch bản synthetic + giả định", cấm placeholder X/Y trong bài nộp).

## Khai báo minh bạch (điền trước khi đo)

- 18/07 sáng, Đức có LỠ THẤY fragment seed khi grep docs (vài câu hỏi demo + mảnh bảng record)
  — đã khai báo. Phượng quyết: dùng số kèm ghi chú, hay hạ xuống "ước lượng"? → **DÙNG SỐ THẬT + GHI CHÚ (phương án a — Phượng chốt 18/07).**
  Lý do: Đức chỉ liếc mảnh vụn (câu hỏi + mẩu bảng), không đọc trọn seed story → ảnh hưởng nhỏ.
  **Bắt buộc kèm câu này mọi nơi báo số** (slide/README/pitch): *"Người đo đã thấy trước một phần dữ liệu,
  nên thời gian làm tay ở đây là MỨC SÀN — điều phối viên thật chưa quen dữ liệu sẽ chậm hơn."*
  → số baseline là cận dưới, không thổi phồng. Trung thực này là điểm cộng tiêu chí 5 (An toàn/Tin cậy).
- Seed là synthetic (không data thật) — số baseline mang giả định đó, ghi rõ khi pitch (LD-D-008).
- **18/07 — ĐỔI PHƯƠNG ÁN (Nam + Phượng đồng ý miệng):** không chạy phiên đo-tay-bấm-giờ nữa.
  Lý do đã trên bàn: người đo đã LỠ THẤY nhiều mảnh seed (khai báo ở trên) → "lần đầu đọc = lúc đo"
  không còn nguyên nghĩa, và sát hạn 18:00. Chuyển sang **ước-lượng op-count có AI hỗ trợ** — đúng
  phương án fallback PLAN-CHAM-DIEM cho phép khi trễ hạn.
  **⚠️ Mọi số ở mục "Kết quả" phía người dưới đây là ƯỚC LƯỢNG, KHÔNG phải đo bấm giờ.** Bắt buộc ghi
  kèm nhãn này ở MỌI nơi báo số (slide/README/pitch). Phía máy là số đo THẬT, để riêng.

## Giao thức (làm đúng thứ tự)

1. Chuẩn bị: giấy/notepad TRẮNG, đồng hồ bấm giờ, bảng tally dưới đây in/mở sẵn. KHÔNG mở app Nexus.
2. Bấm giờ **bắt đầu** = giây đầu tiên mở file seed đầu tiên.
3. Nhiệm vụ: đọc TOÀN BỘ seed story như điều phối viên → tự dựng "bức tranh vận hành" trên giấy
   (task/blocker/decision + ai phụ trách + hạn) → viết tay 1 bản "pulse": các rủi ro chính + việc cần làm.
4. Vừa làm vừa tally MỖI thao tác vào đúng 1 class (gạch đũa, đừng dừng suy nghĩ lâu):
   - **READ_SOURCE** — mở/đọc 1 nguồn (mỗi lần mở/quay lại 1 file = 1 gạch)
   - **TRANSCRIBE** — chép/ghi lại 1 fact ra giấy (1 dòng ghi = 1 gạch)
   - **DECIDE** — 1 phán đoán: cái này là blocker? mức nào? liên quan task nào? (1 phán đoán = 1 gạch)
   - **NAVIGATE** — chuyển qua lại giữa nguồn/ghi chú để đối chiếu (1 lần chuyển = 1 gạch)
5. Bấm giờ **kết thúc** = viết xong dòng cuối bản pulse tay.
6. Điền bảng, chụp bản giấy làm bằng chứng, giao số cho Phượng.

## Kết quả — CANONICAL ở `docs/VAIC/BASELINE.md` (CR-026, sinh tự động)

> Theo **CR-026** (Lead chốt), baseline sinh **tự động** bằng script
> `backend/scripts/baseline_report.py` → file chốt là **`docs/VAIC/BASELINE.md`**.
> Chạy lại ra cùng số; hệ số giả định khai báo ngay trong script + in ra output.
> File EVID này chỉ giữ phần Khai báo minh bạch + tóm tắt; **lấy số từ BASELINE.md**.

**Số chốt** (khớp output script — chạy `python3 backend/scripts/baseline_report.py --live`):

| Phía | Thao tác 4 class (R/T/D/N) | Thời gian |
|---|---|---|
| **LÀM TAY — ƯỚC LƯỢNG** | 14 / 21 / 4 / 14 = **53** | **~22 phút** (giả định khai báo, mức sàn) |
| **VỚI NEXUS — ĐO THẬT** | — | **~1.3 phút** (14 nguồn tuần tự, 41 call thật) · 1 cập nhật ~6s · GET /pulse ~80ms |
| **ROI** | | **~22 phút → ~1.3 phút ≈ giảm ~17×** |

Hệ số khai báo (CR-026): đọc 200 từ/phút · TRANSCRIBE 45s/fact · DECIDE 30s/blocker · NAVIGATE 15s/lần × 1/nguồn.
Nguồn số máy: `llm/logs/calls.jsonl` (call extract THẬT, cache miss) + bấm giờ GET /pulse trên live.

> **Câu bắt buộc khi báo số** (slide/README/pitch): *"Số phía người là ƯỚC LƯỢNG op-count trên
> kịch bản synthetic + giả định thời gian khai báo, KHÔNG phải đo bấm giờ — và là mức sàn. Người thật
> chưa quen dữ liệu sẽ chậm hơn. Phía máy là số đo thật trên live."* (LD-D-008)
