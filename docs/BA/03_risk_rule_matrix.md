# 03 — Risk Rule Matrix (R01–R07)

**Chủ:** BA Đinh Thị Ngọc Phượng · **Ngày:** 2026-07-17 · **Trạng thái:** ✅ **NAM ĐÃ DUYỆT 17/07 đêm (kèm CR-013) — KHÓA**
**Nguồn:** `docs/VAIC/MVP.md` BA-P0.4 + CR-013 · **Owner code:** Lâm · Đổi gì sau thời điểm này phải qua CR mới.

BA định nghĩa business rule; Lâm chỉ map điều kiện vào code, **không tự thêm/bớt rule**.

---

## 1. Bảy rule

| Rule | Điều kiện | Mức | Chữ hiện trên card |
|---|---|---|---|
| **R01** | Có blocker **bất kỳ loại nào** (`external_dependency` / `approval` / `resource_access` / `capacity` / `partial`) đang chặn work item | `at_risk` | "Công việc đang chờ [owner/team]" |
| **R02** | Một blocker chặn **từ 2 work item trở lên** | `high` | "Một việc đang chặn nhiều công việc khác" |
| **R03** | Task chưa `done`, **deadline trong 48 giờ** (chưa tới hạn) | `at_risk` | "Sắp tới hạn nhưng chưa xong" |
| **R04** | Task **không có cập nhật quá 3 ngày** | `watch` | "Chưa có cập nhật gần đây" |
| **R05** | Task **thiếu owner hoặc deadline** | `watch` | "Chưa rõ ai làm hoặc hạn khi nào" |
| **R06** | Blocker có **deadline trong 24 giờ hoặc đã quá hạn** | `high` | "Cần xử lý ngay" |
| **R07** 🆕 | Task chưa `done`, **deadline ĐÃ QUA** — kể cả khi **không có blocker nào** | `high` | "Đã quá hạn, chưa có báo cáo hoàn thành" |

**Ba mức:** `watch` < `at_risk` < `high`.

### R01 mở rộng mọi loại blocker — Nam chốt (CR-013)

MVP.md BA-P0.4 viết R01 chỉ cho `external_dependency`/`approval` — theo đó thì blocker `resource_access`/`capacity`/`partial` **không trúng rule nào và tàng hình trên Pulse** (ca B-03 trong file 04 mất tích khỏi demo). Nam chốt: **mọi blocker đã confirm đều nhả R01 `at_risk`** — blocker nào cũng đáng hiện lên Radar. MVP.md đã sửa cùng CR-013.

### R01 áp CẢ HAI chiều — blocker VÀ task bị chặn (Lead 18/07 đêm, CR-030)

**Trước:** R01 chỉ tạo card `at_risk` trên chính **BLOCKER**. Task bị chặn (title khớp `affected_work`) chỉ mang luật riêng của nó (thường R04 `watch`) → card task ghi *"Bị chặn bởi X"* mà mức chỉ **"Cần để ý"** — Lead phản hồi 18/07 là vô lý.
**Nay:** **task đang bị chặn cũng nhả R01 `at_risk`** (mức cao nhất thắng → đè `watch`), lý do *"Đang chờ [bên phụ trách]"*. Quan hệ **2 chiều**: card blocker giữ R01 của nó, card task thêm R01 của nó. Khớp theo **title chuẩn hóa** (mirror FE `blockedByTask`). Engine: `rules/engine.py` map `blocked_by_title`. Grounding giữ nguyên — vẫn giải thích mức bằng đúng R01.

### R07 — rule BA thêm, Nam ĐÃ DUYỆT (CR-013)

**Lỗ hổng:** R01–R06 chỉ bắt việc **bị chặn**. Việc **không ai chặn mà vẫn trễ** thì lọt lưới — R06 chỉ bắt *blocker* quá hạn, không bắt *task* quá hạn. Phiếu BA sáng 17/07 (CR-008) có luật "quá hạn"; khi CR-011 thay CR-008 bằng R01–R06 thì **luật này rơi mất** — nhiều khả năng không cố ý.

**Vì sao mức `high`, BA chốt:** việc bị chặn còn có lý do và có người để hỏi. Việc trễ mà **không ai chặn** thì chỉ là **bỏ quên** — mà bỏ quên mới là thứ giết deadline. Không có gì để bào chữa → mức cao nhất.

**Phân biệt R03 vs R07:** R03 = **chưa tới hạn**, còn ≤48h (nhìn về trước, cảnh báo sớm). R07 = **đã qua hạn** (đã trễ rồi). Hai rule không chồng nhau.

**"Cảnh báo" nghĩa là gì:** hiện **risk card trên Pulse** để người điều phối nhìn thấy. **Không** gửi thông báo, **không** báo cho ai, **không** escalate — máy không được tự đi nói với người khác (guardrail MVP.md). Báo cấp trên là việc của **người** sau khi nhìn thấy card.

---

## 2. Precedence — khi một việc trúng nhiều rule

**Luật:**
1. **Lấy mức CAO NHẤT** trong các rule trúng.
2. **Liệt kê ĐỦ mọi rule đã trúng** trên card — không giấu bớt.

Ví dụ: task trúng R03 (`at_risk`) **và** R02 (`high`) → card mức **`high`**, nhưng ghi rõ *"khớp R02, R03"*.

**Vì sao phải liệt kê đủ:** judge hỏi *"sao cái này mức cao?"* → chỉ vào rule, trả lời bằng **luật** chứ không phải bằng model. Giấu bớt rule là mất đúng luận điểm đó.

---

## 3. Thứ tự sắp xếp trên Pulse

Luật cứng, **công khai trong UI và khi pitch** — không phải AI xếp:

1. Mức `high` trước, rồi `at_risk`, rồi `watch`
2. Trong cùng mức: **chặn nhiều việc nhất lên đầu** (số `affected_work` giảm dần)
3. Rồi tới: **quá hạn lâu nhất**
4. Rồi tới: **sắp tới hạn gần nhất**
5. Còn lại: thứ tự ổn định (theo `created_at` của source)

**Cùng dữ liệu → cùng thứ tự, mọi lần.** Có test.

---

## 4. Ba luật bảo toàn

1. **Chỉ chạy trên `confirmed`.** `draft` không sinh card. *(Ngữ nghĩa theo CR-015: `confirmed` = record qua schema validate + `source_quote` thật, hệ thống auto-commit — không còn người bấm Confirm; `draft` = fail validate/thiếu quote, vẫn không sinh card. Điều kiện chạy rule của R01–R07 không đổi.)*
2. **Mỗi card phải có evidence + next action.** Card không trỏ về được `source_quote` là bug.
3. **AI không xếp mức, không xếp thứ tự.** Toàn bộ mục này là luật cứng — ai tính lại cũng ra y hệt.

---

## 5. Quy tắc thời gian

- **So hạn theo NGÀY, không theo giờ (Nam chốt, CR-013).** Seed dùng offset cấp ngày (`T+1`, `T-2`…) mà rule so theo giờ thì kết quả nhảy tùy giờ chạy demo (9h sáng khác 9h tối). Quy đổi chuẩn, Lâm code đúng từng dòng:
  - **R03** = task chưa `done` và `deadline_date` là **hôm nay hoặc mai** (chưa qua);
  - **R06** = blocker có `deadline_date` là **hôm nay hoặc đã qua**;
  - **R07** = task chưa `done` và `deadline_date` **< hôm nay** (đã qua hẳn);
  - Deadline hôm nay → còn trong hạn (R03/R06 tùy loại), **không** tính là quá hạn của R07.
  - Hệ quả deterministic: deadline `T+1` **không bao giờ** trúng R06/R07, dù demo chạy mấy giờ.
- **Mốc "hôm nay"** = thời điểm chạy rule (không phải ngày hệ thống tuỳ tiện — dùng `created_at` của seed để tính khi chạy trên seed data, nếu không R03/R04/R06 sẽ lệch khi demo ở ngày khác).
- **"Không có cập nhật"** (R04) đếm theo **ngày ghi trong nguồn** (`SourceDocument.created_at`), **không** theo ngày nạp dữ liệu. Nạp một lần mà đếm theo ngày nạp → mọi task đều "vừa cập nhật" → **R04 không bao giờ chạy**.
- **`deadline_text` là chữ** (*"thứ Năm"*, *"tuần sau"*) → backend quy đổi ra ngày, neo theo `created_at` của source. AI **không** quy đổi.

---

## 6. Điều kiện dữ liệu mẫu (kiểm ở file 04)

Không có mấy ca này thì rule tương ứng **không bao giờ nhả card lúc demo**:

| Rule | Dữ liệu mẫu phải có |
|---|---|
| R01 | ≥1 blocker bất kỳ loại nào (đủ 5 loại thì tốt — file 04 có đủ) |
| **R02** | ≥1 blocker chặn **≥2 work item** — *đây là cảnh đắt nhất của demo (cross-team dependency)* |
| R03 | ≥1 task deadline trong 48h, chưa `done` |
| **R04** | ≥1 task có update **cũ hơn 3 ngày** — ⚠️ seed phải set `created_at` lùi lại, không thì R04 câm |
| R05 | ≥1 task thiếu owner **hoặc** thiếu deadline |
| R06 | ≥1 blocker deadline trong 24h hoặc đã quá hạn |
| **R07** | ≥1 task **đã quá hạn, không có blocker nào** — chứng minh việc bỏ quên không lọt lưới |

**Ca âm bắt buộc:** ≥1 task bình thường **không trúng rule nào** → chứng minh máy không hô bừa.

---

## Kế thừa từ phiếu BA sáng 17/07

| Quyết định | Số hiệu | Trạng thái |
|---|---|---|
| Sắp xếp bằng luật cứng công khai, không để AI xếp ưu tiên | BA-D-004 | ✅ giữ — §3 |
| Chặn nhiều việc nhất lên đầu | BA-D-004 | ✅ giữ — §3 mục 2 |
| Chỉ chạy trên dữ liệu đã confirm | BA-D-003 | ✅ giữ — §4 mục 1 |
| Đếm theo ngày trong nguồn, không theo ngày nạp | BA-D-003 | ✅ giữ — §5 |
| Không real-time / không chạy nền | BA-D-003 | ✅ giữ — rule chạy khi tạo Pulse |
| Cảnh báo "nhìn về trước" (neo deadline) | BA-D-003 | ◐ **một phần** — R03/R06 nhìn về trước; R04 nhìn về sau (3 ngày) nhưng chỉ mức `watch`, thấp nhất |
| Luật **"quá hạn"** | CR-008 luật 1 | ✅ **khôi phục thành R07** — CR-011 làm rơi mất khi thay CR-008 bằng R01–R06; BA phát hiện 17/07 tối, chốt mức `high` |
| Quá hạn / sắp tới hạn / chặn N việc = 3 luật | CR-008 | ↻ **thay bằng R01–R07** (CR-011 + R07) — nội dung phủ đủ cả 3 |
