# Runbook import seed "VAIC Story" — cho Nam

Bộ seed mới: `fixtures/seed/_vaic_story/07_vaic_story.json` (đã duyệt, đã
validate: 20 task · 34 source · 5 blocker · 6 decision · 4 team · 8 người).
Import = **thay toàn bộ** kịch bản 04_workshop cũ, dữ liệu cũ xoá theo `make reset`.

## Các lệnh chạy theo thứ tự

```bash
cd ~/workspace/share-projects/aiv-nexus

# 0. Nhìn git status trước — có file dở của người khác thì không đụng (Rule 2)
git status

# 1. Swap file (loader nạp mọi *.json ở gốc fixtures/seed/ — để cả 2 là trộn kịch bản)
mkdir -p fixtures/seed/_archive
mv fixtures/seed/04_workshop.json fixtures/seed/_archive/
mv fixtures/seed/_vaic_story/07_vaic_story.json fixtures/seed/

# 2. Rebuild api — fixtures được COPY vào image, không rebuild là seed bản cũ
docker compose up -d --build api

# 3. Reset + seed lại (BẮT BUỘC reset — seed đè sẽ bị skip vì cơ chế idempotent theo seed_key/title)
make reset

# 4. Smoke sau deploy
make smoke
```

Tuỳ chọn: muốn tái lập đúng ngày trong câu chuyện (T = 16/06/2026) thì set
`SEED_BASE_DATE=2026-06-16` trước khi seed. **Mặc định KHÔNG set** — ngày tự
neo theo hôm nay, rule R01–R07 nhả đúng như thiết kế cho demo.

## Kiểm tra sau import (Pulse kỳ vọng)

- **0 High**
- **8 At Risk**: B-02/B-03/B-04/B-05/B-06 (R01) + T-01/T-02 (R03) + T-04 (R03, card gộp thêm R04)
- **2 Watch**: T-12 (R04 im 5 ngày) + T-15 (R05 chưa có owner)

## ⚠ 3 điều KHÔNG làm

1. **KHÔNG paste U-01 khi import** — U-01/B-01 (trang Thể lệ chặn 3 việc) cố ý
   held-out, chỉ paste sống trong demo để card HIGH mọc trước mắt judge.
   Text paste nằm trong key `_held_out` của file seed.
2. **KHÔNG điền rationale cho D-02** ("Hạn Đăng Ký Sớm: trước 18/06") — null có
   chủ đích, là câu hỏi TỪ CHỐI của demo moment 4.
3. **KHÔNG sửa wording update** — giọng 8 nhân vật + 2 update nhiễu là thiết kế
   theo SEED-SCENARIO.md (nhiễu để chứng minh extraction biết lọc).

## Sau khi xanh

- Ghi 1 entry CR vào `docs/VAIC/CR.md` + nhắn nhóm (bản nháp sẵn trong
  `_vaic_story/README.md`) — DB demo chung đã đổi kịch bản, ai giữ script/slide
  theo kịch bản 04 cũ cần sync.
- UAT/acceptance chạy lại theo `_pulse_expected` + `_memory_qa` trong file seed.
