# Kịch bản seed "VAIC Story" — BTC Vietnam AI Innovation Challenge 2026

Bộ dữ liệu kể câu chuyện **Ban tổ chức VAIC 2026 giai đoạn nước rút trước hạn
Đăng Ký Sớm 18/06**, xây từ nội dung công khai của website
`vietnamaichallenge.com` (mốc đăng ký, D-Day 17–19/07 tại FPT Tower, Launch
Your Journey, Ambassador, đội 2–6 người) + cấu trúc demo theo
`docs/SEED-SCENARIO.md` (blocker ẩn, 4 demo moment, câu hỏi từ chối).

**Trạng thái: STAGED — loader KHÔNG nạp file trong subdir này.** Nhân vật và
số liệu vận hành nội bộ là hư cấu (synthetic — đúng quy định BTC về dữ liệu);
chỉ mốc/cơ cấu công khai lấy từ website.

## Vì sao chưa kích hoạt

- Nội dung/wording seed thuộc quyền duyệt của **Phượng (BA)** (CLAUDE.md Rule 1).
- Kích hoạt = đổi kịch bản demo trên **DB live dùng chung cả đội** → cần nhắn
  nhóm + entry CR trước.
- `fixtures/seed/` là phân vùng của **Lâm** — báo Lâm trước khi swap.

## Kích hoạt (4 bước — giống quy trình `_gacw/`)

1. **Swap file**: move `04_workshop.json` → `fixtures/seed/_archive/`, move
   `_vaic_story/07_vaic_story.json` → `fixtures/seed/`.
   (Loader nạp mọi `*.json` ở gốc — để cả hai là 2 kịch bản trộn nhau.)
2. **Rebuild** (fixtures được COPY vào image): `docker compose up -d --build api`
3. `make reset` — bắt buộc reset, seed đè sẽ bị skip vì seed_key/title trùng cơ chế idempotent.
4. **Paste sống U-01** (text trong `_held_out` của fixture) trong demo — blocker
   ẩn B-01 CỐ Ý không seed để card HIGH mọc live.

Muốn tái lập đúng ngày trong câu chuyện: `SEED_BASE_DATE=2026-06-16`.

Kỳ vọng Pulse **trước** paste: 0 High · 8 At Risk (B-02…B-06 theo R01;
T-01/T-02/T-04 theo R03) · 2 Watch (T-12 theo R04; T-15 theo R05).
**Sau** paste + confirm: HIGH "Trang Thể lệ & FAQ chưa live" (R02 + R06).

## ⚠ Hai chỗ CỐ Ý — đừng "sửa cho đủ"

- **D-02 (`Hạn Đăng Ký Sớm: trước 18/06`) rationale = null CÓ CHỦ ĐÍCH** — là
  câu hỏi từ chối của demo moment 4 ("Tại sao hạn đăng ký sớm là 18/06?").
  Điền rationale vào là hỏng moment. Xem `_q6_refusal` trong fixture.
- **U-01/B-01 không được seed trước** — paste sống trong demo.

## Bản nháp entry CR (khi kích hoạt)

> CR-0xx — Thay kịch bản seed demo: 04_workshop → 07_vaic_story (câu chuyện BTC
> VAIC 2026, data synthetic từ nội dung công khai website BTC). Lý do: demo kể
> đúng bối cảnh cuộc thi đang tham gia, judge nhận ra ngay bài toán. Impact:
> DB demo reset toàn bộ; UAT pack cần chạy lại theo `_pulse_expected`/`_memory_qa`
> mới; ai đang giữ kịch bản cũ trong slide/video cần sync. Người làm: <tên>.
> Wording: Phượng đã duyệt <ngày>.

## Bản nháp tin nhắn nhóm

> @all Mình đã dựng xong bộ seed mới kể câu chuyện BTC VAIC 2026 (nước rút hạn
> đăng ký sớm 18/06) tại `fixtures/seed/_vaic_story/` — CHƯA kích hoạt, chưa
> đụng DB chung. @Phượng duyệt wording giúp mình (đặc biệt giọng 8 nhân vật +
> 2 chỗ cố ý để trống ghi trong README). @Lâm xem giúp phần swap vào phân vùng
> seed. OK hết thì mình chạy 4 bước kích hoạt trong README và ghi CR.
