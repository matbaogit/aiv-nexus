# ③ Tính khả thi kinh doanh & Lộ trình Pilot — 20đ

**Tuyên bố:** Giải đúng nỗi đau tốn thời gian thật của điều phối viên một ban tổ chức sự kiện/cuộc thi nhiều ban; đo được bằng baseline có kiểm soát; có lộ trình pilot 3 tháng với chính **Ban tổ chức VAIC** (đơn vị ra đề — cũng là người dùng đầu tiên).

## ROI — trước/sau (số từ [`docs/VAIC/BASELINE.md`](../../VAIC/BASELINE.md) — sinh tự động bởi `backend/scripts/baseline_report.py`)

Cùng một bộ dữ liệu tuần (14 nguồn):
- **Làm tay:** đọc rải rác → tự dựng bức tranh vận hành → ghi ra rủi ro + việc cần làm.
- **Với Nexus:** dán update → tự có Pulse + rủi ro có bằng chứng + tra cứu được.

| Chỉ số | Làm tay | Với Nexus |
|---|---|---|
| Thời gian dựng bức tranh (14 nguồn) | **~21 phút** (khoảng 16–32) | **~1.3 phút** (78s đo thật) |
| Thao tác chép tay | **~53 thao tác** (21 chép tay) | **~0** (AI làm) |
| Xử lý 1 tin nhắn lẻ khi vừa tới | đọc + chép + phán đoán | **~6 giây** (dán → record) |
| Phán đoán (blocker? mức nào?) | ~25 lần, tự làm | vẫn người, **nhưng có bằng chứng** |

→ **Giảm ~16 lần** thời gian; **chép tay về 0**.

> ⚠️ **CÂU BẮT BUỘC khi báo số** (slide/README/pitch): *"Số phía người là **ước lượng** op-count trên kịch bản **synthetic** + giả định thời gian nêu rõ, **không phải đo bấm giờ**, và là **mức sàn** — người thật chưa quen dữ liệu sẽ chậm hơn. Phía máy là **đo thật** trên live (41 lần gọi extract thật)."* (LD-D-008)

**Vì sao là ước lượng, không phải đo bấm giờ:** người dự kiến đo (Đức) đã lỡ thấy trước một phần dữ liệu → "lần đầu đọc = lúc đo" không còn nguyên nghĩa; chuyển sang đếm op-count có luật công khai, tái lập được từ cấu trúc seed. Trung thực này ăn điểm tiêu chí ⑤.

## Câu nói khi pitch
> "Mỗi nhịp cập nhật, điều phối viên mất khoảng **20 phút** dựng lại bức tranh từ tin nhắn rải rác của nhiều ban — ước lượng trên kịch bản mẫu. Nexus đưa về **hơn một phút**, chép tay về **0**. Và Ban tổ chức VAIC — chính đơn vị ra đề — là nơi pilot đầu tiên: ba tháng, một kỳ sự kiện → ba ban → đo lại."

---

## Khung slide (2 slide: ROI + Pilot)

### Slide ROI — "Từ 20 phút xuống hơn 1 phút"
- **Tiêu đề:** Giảm ~16× thời gian dựng bức tranh vận hành
- **Đồ hoạ:** 2 cột — Làm tay (~21 phút · 53 thao tác) vs Nexus (~1.3 phút · chép tay 0)
- **1 dòng đắt:** "Chép tay biến mất. Phán đoán vẫn là của người — nhưng giờ có bằng chứng."
- **Chân slide (bắt buộc, chữ nhỏ):** *ước lượng op-count trên dữ liệu synthetic + giả định thời gian; mức sàn; phía máy đo thật trên live.*

### Slide Pilot — "Chủ pilot là chính Ban tổ chức VAIC"
- **Timeline 3 tháng** (dùng bảng dưới)
- **1 dòng đắt:** "Không đi tìm khách hàng giả định — đơn vị ra đề chính là người dùng đầu tiên."
- **KPI + chi phí** (dưới)

## Lộ trình Pilot 3 tháng (chủ pilot = chính Ban tổ chức VAIC)

| Tháng | Việc | KPI đo |
|---|---|---|
| 1 | Chạy cho **một kỳ sự kiện/cuộc thi thật** (1 điều phối viên, 1 nhịp cập nhật) | Thời gian dựng bức tranh vận hành ↓ |
| 2 | Mở rộng **3 ban** | Số blocker chéo ban phát hiện **sớm** (trước cuộc họp) ↑ |
| 3 | Đo lại + quyết mở rộng | % câu tra cứu **có nguồn** (không bịa); độ hài lòng điều phối viên |

**Dữ liệu thật chỉ vào pilot khi có consent** — bản demo dùng dữ liệu synthetic, ghi rõ.

## Chi phí vận hành (ước tính — quy mô ~100 người điều phối/thành viên các ban)
- **AI ≈ $10/tháng**: Gemini 3 Flash ($0.50/M in · $3/M out) cho ~2.200 lượt trích xuất + ~2.500 lượt tra cứu/giải thích, Gemini Embedding 2 ($0.20/M) cho linking/search. AI chỉ gọi lúc trích xuất/giải thích/tra cứu — không chạy nền.
- **1 VPS 4 vCPU / 8–16 GB RAM / 100 GB NVMe** (chạy đủ Postgres + API + web): ~400–800 nghìn đ/tháng ở nhà cung cấp VN.
- → **Tổng ≈ $25–40/tháng (~0,6–1 triệu đ)** cho cả một ban tổ chức ~100 người điều phối — *ước tính theo đơn giá công bố 07/2026 + giả định tần suất nêu trên; chi phí AI tỉ lệ thuận lượng dùng.*

## ⚠️ Còn thiếu
- Dựng slide hình từ khung trên (Nam + Phượng — cho Demo Day, không chặn nộp).
