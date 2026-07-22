> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-07 — Operations Pulse 4 mục + Rule Engine 3 luật

**Owner:** Đức · **Phase:** P1 render → P3 rule engine · **Ref:** WS-09 · CR-008/010 · CAP-017/018 · EVAL-009/011 · F-15/16/17+negative · demo bước 11–14

## Mục tiêu
Pulse render **deterministic** từ snapshot confirmed state — LLM không sinh chữ nào trong Pulse. Rule engine 3 luật cứng chạy đúng lúc bấm Generate.

## API
- `POST /api/v1/pulse/generate` → `{pulse_id, state_version}` — chụp snapshot state tại version đó; cùng snapshot → output identical (byte-so-sánh được)
- `GET /api/v1/pulse/latest` (CAP-018)

## 4 mục (CR-010 — đúng thứ tự, đúng tên BA-D-012)
1. **Thông tin đã xác nhận** — ObservedClaim confirmed, chép từ nguồn, mỗi fact 1 citation click về span.
2. **Máy suy luận — đã duyệt (nên kiểm lại)** — DerivedAssessment CONFIRMED_BY_HUMAN. Không bao giờ trộn vào mục 1.
3. **Chưa phân định được** — conflict UNRESOLVED.
4. **Việc cần bạn xử lý** — output rule engine + item cần làm rõ + candidate chờ duyệt. KHÔNG có mục 5.

## Rule engine (CR-008 — không AI, chỉ trên claim confirmed, "hôm nay" = `reporting_period.end`)
| Luật | Công thức | Fixture |
|---|---|---|
| 1 Quá hạn | `deadline < period.end` và không có claim báo xong | F-15 → *"Poster quá hạn 3 ngày"* |
| 2 Sắp tới hạn mà im | `0 ≤ deadline − period.end ≤ 4d` **và** không update trong `[deadline−4d, period.end]` (ngày lấy từ NỘI DUNG nguồn, không phải ngày import) | F-16 → *"hạn 20/7, còn 3 ngày, 6 ngày không ai cập nhật"* |
| 3 Dependency chặn N việc | đếm trực tiếp 1 bậc, không truy chuỗi | F-17 → *"Danh sách khách mời đang chặn 2 việc"* — lên đầu |
Sắp xếp mục 4 (BA-D-004, công khai): chặn nhiều nhất → quá hạn lâu nhất → im lâu nhất → còn lại thứ tự ổn định.

## Acceptance
| Kiểm | Bằng |
|---|---|
| Pulse đủ đúng 4 mục, parse deterministic | EVAL-011 (`pulse_assertions.json`) |
| Statement không nguồn/unresolved KHÔNG lọt vào Pulse | EVAL-009 forbidden facts (F-11) |
| F-15/16/17 ra đúng 3 dòng expected; **negative (deadline 30/8, im lâu) → máy IM** | unit + pulse_assertions |
| Cùng state_version → 2 lần generate identical | EVAL-011 |
| Field null → ô trống chủ ý, không đoán | demo b12 giải thích |

## Cấm
Không real-time/chạy nền ("chu kỳ tuần, sớm hơn cuộc họp — không phải sớm từng giây"). LLM không đụng Pulse. Không mục "Máy tính" riêng.

## DoD
EVAL-009/011 pass; 4 case rule engine unit-test xanh; demo b11 regenerate sau clarify → nội dung mới gắn state_version mới.
