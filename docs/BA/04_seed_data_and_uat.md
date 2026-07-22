# 04 — Seed data & UAT

**Chủ:** BA Đinh Thị Ngọc Phượng · **Ngày:** 2026-07-17, **sync kịch bản 2026-07-19** · **Trạng thái:** kịch bản seed đã đổi (CR-029) — bản này mô tả seed đang chạy
**Nguồn:** `docs/VAIC/MVP.md` BA-P0.5 + BA-P0.6 · **Owner nhập liệu:** Lâm · **Owner duyệt nội dung:** BA

> **⚠️ CẬP NHẬT ĐỒNG BỘ HỆ THỐNG (2026-07-19) — seed demo đã thay theo CR-029.**
> Bản cũ mô tả kịch bản **workshop cộng đồng AIV 25/8** (`fixtures/seed/04_workshop.json`) — file đó đã **ARCHIVE** (`fixtures/seed/_archive/`), loader không nạp nữa.
> Seed đang chạy là **`fixtures/seed/07_vaic_story.json`** — kịch bản **"Ban tổ chức Vietnam AI Innovation Challenge 2026 — nước rút trước hạn Đăng Ký Sớm 18/06"** (data synthetic từ nội dung công khai `vietnamaichallenge.com`). Bản này đã viết lại §1/§3–§6/§8/§9 theo data thật trong file seed đó. **Quy tắc ngày (§2), R07 (§7), luật chấm (§9) không phụ thuộc kịch bản → giữ nguyên.** Nội dung/wording cuối vẫn thuộc quyền BA (Phượng đã duyệt wording seed khi swap — CR-029).
> Nguồn chuẩn cho từng row: **chính file `07_vaic_story.json`** (có sẵn metadata `_pulse_expected` / `_memory_qa` / `_held_out` inline). Doc này tóm tắt phần nghiệp vụ + mapping rule; không chép lại nguyên văn 34 nguồn.

---

## 1. Câu chuyện

**BTC Vietnam AI Innovation Challenge 2026 — giai đoạn nước rút trước hạn Đăng Ký Sớm 18/06.** Một **trang Thể lệ & FAQ chưa live** trên website đang chặn ba việc truyền thông của ba đầu mối khác nhau (chuỗi countdown đăng ký sớm, email nhắc hạn, media kit gửi các trường). Đó là trục của cả demo — nhưng **không update nào nói thẳng "tôi bị chặn"**: bằng chứng rải ở 4 mảnh, 4 người, 3 team, 4 ngày; hệ thống ghép được vì đọc hết cả 4 kênh (xem §5, B-01).

**Bốn team:** Truyền thông · Cộng đồng · Đối tác · Vận hành

**Tám đầu mối (person):**

| Tên | Vai trò trong câu chuyện |
|---|---|
| Vy | Truyền thông — countdown đăng ký sớm, thông cáo báo chí |
| Tùng | Truyền thông/nội dung web — **trang Thể lệ & FAQ**, bài giới thiệu track, teaser reel |
| Khải | Cộng đồng — trực Circle, báo cáo đăng ký, lịch workshop |
| My | Truyền thông/cộng đồng — email nhắc hạn, dựng space Circle |
| Hạnh | Đối tác — mentor, hợp đồng food truck |
| Long | Đối tác — media kit các trường, Problem Bank |
| Sơn | Vận hành (Ops Lead) — sơ đồ khu thi đấu, khảo sát food truck, chỗ ngồi |
| Chi | Vận hành — in standee/backdrop, form suất ăn |

**Người ra quyết định = "Ban điều hành"** (mọi decision D-01…D-06 do Ban điều hành chốt), tách khỏi các đầu mối vận hành. Cần tách nhân vật này để chứng minh luật *"AI chỉ ghi nhận ai đã quyết, không tự xác lập quyết định"* (BA-D-011).

---

## 2. ⚠️ Quy tắc ngày tháng — Lâm đọc kỹ *(không đổi so với bản trước — scenario-agnostic)*

**Seed KHÔNG được dùng ngày cứng.** Ghi cứng thì demo mỗi ngày ra một kết quả — số nhảy, R03/R04/R06/R07 lệch.

**Dùng offset so với ngày nạp.** Gọi `T` = ngày chạy seed loader. Kịch bản VAIC neo gốc **`SEED_BASE_DATE=2026-06-16`** ("hôm nay" trong truyện); để mặc định (không set biến) thì mọi mốc trôi theo ngày chạy thật.

| Ký hiệu | Nghĩa | Dùng cho |
|---|---|---|
| `T-5` | 5 ngày trước khi nạp | update cũ → **R04 nhả card** |
| `T-2` | 2 ngày trước | task đã quá hạn → **R07** |
| `T+1` | mai | deadline gấp → **R03** (task) |
| `T+3`, `T+5`… | sau này | task bình thường |

**Hai quy tắc kèm theo (Nam chốt 17/07 đêm — vẫn áp):**
- **Seed được tự do tạo record về quá khứ** — backdate `created_at`/`last_update_at`/deadline là cách duy nhất để UI hiện đủ các ca (stale, quá hạn). Task seed thẳng vào DB là hợp lệ (CR-014); card của nó lấy evidence từ chính record khi không có `source_quote`.
- **So hạn theo NGÀY, không theo giờ** (CR-013, chi tiết `03_risk_rule_matrix.md §5`): deadline `T+1` không bao giờ trúng R06/R07 dù demo chạy mấy giờ; muốn ca "quá hạn" thì đặt `T-1` trở về trước.

---

## 3. Nguồn dữ liệu — 34 SourceDocument

**25 status update + 9 biên bản họp = 34 nguồn** (đọc từ `07_vaic_story.json`; nguyên văn từng nguồn nằm trong file seed — không chép lại đây). Sinh ra: **20 task · 5 blocker · 6 decision · 8 person · 4 team** (+77 record). Ba record đã `done` (T06 teaser reel, T09 báo cáo đăng ký tuần 2, T11 hợp đồng food truck).

**Một cặp CỐ Ý giữ ngoài seed (đừng "nạp cho đủ"):**

| Mã | Là gì | Vì sao held-out |
|---|---|---|
| **U-01 + B-01** ⭐ | Update mở màn (giọng Vy) + blocker *"Trang Thể lệ & FAQ chưa live"* chặn **3 việc** | **KHÔNG nạp sẵn** — paste sống trong demo (UAT-04 / moment 2): paste → extract → **auto-commit (CR-015, không còn nút Confirm)** → Pulse mọc card **HIGH** (R02 chặn 3 việc + R06 hạn 17:00 hôm nay) ngay trước mắt judge. Nạp sẵn thì paste lại ra bản sao B-01, R02 đếm lệch. |
| **D-02** (rationale = null) | Decision *"Hạn Đăng Ký Sớm: trước 18/06"* — **chỉ ghi mốc, KHÔNG ghi lý do** | Giữ để câu hỏi *"vì sao hạn 18/06?"* phải **TỪ CHỐI** (không có bằng chứng lý do). **ĐỪNG điền rationale** — "sửa cho đủ" là hỏng moment từ chối (§8, Q6). |

**"Blocker ẩn" — luận điểm đắt nhất của demo (`_hidden_blocker_design`):** không update nào nói thẳng "tôi bị chặn vụ thể lệ". Bằng chứng rải: **U-05** (Tùng lạc quan *"mai em đẩy lên"* rồi im 4 ngày → R04) · **U-04** (Vy nhắc thoáng *"nội dung chờ trang thể lệ live là lên lịch"*) · **U-08** (My: email soạn xong *"còn mỗi link thể lệ final"*) · **U-15** (Long: media kit *"còn thiếu mỗi phần thể lệ đính kèm"*). Không ai đọc đủ 4 kênh nên không ai ghép được — hệ thống ghép được.

## 4. Sáu quyết định — đều do "Ban điều hành" chốt

| Mã | Quyết định | Rationale | Nguồn |
|---|---|---|---|
| D-01 | Tổ chức D-Day tại **FPT Tower**, Cầu Giấy, Hà Nội | có (đối tác hỗ trợ không gian; tầng 1 đủ diện tích) | M-01 |
| **D-02** | **Hạn Đăng Ký Sớm: trước 18/06** | **null (CỐ Ý — xem §3)** | M-03 |
| D-03 | Quy mô đội thi **2–6 thành viên** | có (cân bằng vai trò dev/designer/strategist) | M-05 |
| D-04 | Quy trình đăng ký 3 bước: LUMA → Circle → Hackathon Platform | có | — |
| D-05 | Triển khai chương trình hỗ trợ di chuyển *"Launch Your Journey"* | có | M-04 |
| D-06 | Miễn phí tham gia, có suất ăn + food truck 24h | có | — |

**Cả sáu do "Ban điều hành" chốt** — không phải đầu mối vận hành. Đây là chỗ chứng minh luật BA-D-011. D-02 để null là chỗ chứng minh no-evidence refusal.

## 5. Năm blocker seeded (B-02…B-06) + B-01 held-out

| Mã | Loại | Chặn việc gì | Ai giữ | Deadline | Rule nhả |
|---|---|---|---|---|---|
| **B-01** ⭐ *(held-out)* | `external_dependency` | **Chạy chuỗi countdown đăng ký sớm · Gửi email nhắc hạn · Gửi media kit các trường** (**3 việc, 3 người**) | Tùng / Truyền thông | *"trước 17:00 hôm nay"* | **R02 `high`** (chặn 3 việc) + R06 (hạn hôm nay) — **chỉ có sau paste sống** |
| B-02 | `approval` | Soạn & phát hành thông cáo báo chí đợt 1 (T17) | Đầu mối phía NIC | `trước 19/06` | R01 `at_risk` |
| B-03 | `resource_access` | Dựng space #team-intros trên Circle (T07) | Quản trị nền tảng Circle | — | R01 `at_risk` |
| B-04 | `capacity` | Chốt sơ đồ khu thi đấu LED tầng 1 (T13) | Sơn (Ops Lead, tự kẹt — bị kéo sang khảo sát food truck) | `22/06` | R01 `at_risk` |
| B-05 | `partial` | Công bố đội ngũ mentor đợt 1 (T10) | Doanh nghiệp đối tác (3 mentor chờ duyệt lịch) | `20/06` | R01 `at_risk` |
| B-06 | `partial` | Thu problem statement cho Problem Bank (T12) | Doanh nghiệp gửi đề bài (2 DN chưa gửi số liệu) | `26/06` | R01 `at_risk` |

**Đủ 5 loại blocker — nhưng `external_dependency` CHỈ xuất hiện sau paste sống (B-01).** Trước paste, 5 blocker seeded phủ 4 loại: `approval` / `resource_access` / `capacity` / `partial`×2. Judge thấy đủ 5 loại là ở bước UAT-04.

**B-01 là cảnh đắt nhất:** một trang web → ba việc → ba người. Không có nó thì R02 không chạy và bài demo mất luận điểm cross-team + luận điểm "blocker ẩn".

**Blocker thứ 7 của câu chuyện (hợp đồng food truck chờ pháp chế) đã RESOLVED trước T** — schema v2 chưa có trạng thái `resolved` nên kể bằng **U-17 + task T-11 `done`**, KHÔNG seed row blocker.

## 6. Hai mươi task — điểm rule đáng chú ý

Danh sách đầy đủ 20 task nằm trong file seed. Các ca kích hoạt rule (theo `_pulse_expected`):

| Task | Status | Owner | Deadline | Rule |
|---|---|---|---|---|
| T-01 Chạy chuỗi countdown đăng ký sớm | `in_progress` | Vy | `T+1` (sáng mai 17/06) | **R03** |
| T-02 Gửi email nhắc hạn đăng ký sớm | `in_progress` | My | `T+1` (mai 17/06) | **R03** |
| T-04 Cập nhật **trang Thể lệ & FAQ** bản final | `in_progress` | Tùng | `T+1` (trước 17:00 mai) | **R03 + R04** (Tùng im 4 ngày — "blocker ẩn") |
| T-12 Thu problem statement cho Problem Bank | `in_progress` | Long | `26/06` | **R04** (im 5 ngày) |
| T-15 Dựng flow check-in D-Day (QR + referral) | `todo` | **null** | `trước 06/07` | **R05** (chưa có owner) |
| T-07/T-10/T-13/T-17 (các task `blocked`) | `blocked` | — | tương lai | **R01 `at_risk`** (title khớp `affected_work` của B-03/B-05/B-04/B-02 — CR-030) |

**Ca `done` (không trúng rule):** T-06, T-09, T-11 — chứng minh máy không hô bừa với việc đã xong. Các task còn lại (tương lai, đủ owner+deadline) không trúng rule nào — **ca âm bắt buộc**.

> **CR-030 đổi số At Risk:** ma trận cũ (CR-013) áp R01 chỉ lên **card blocker**; task `blocked` giữ luật riêng và phần lớn lọt xuống watch/không card. **CR-030** cho task đang bị chặn (title khớp `affected_work`) cũng nhả **R01 `at_risk`** → 4 task `blocked` (T-07/T-10/T-13/T-17) nay lên card At Risk. Xem mục "Pulse kỳ vọng" ngay dưới.

**Pulse kỳ vọng:**
- **Thiết kế seed CR-029 (trước CR-030):** `0 High · 8 At Risk · 2 Watch`. At Risk = 5 blocker (B-02…B-06, R01) + T-01/T-02 (R03) + T-04 (R03+R04); Watch = T-12 (R04) + T-15 (R05).
- **Trên HEAD (sau CR-030):** thêm ~4 card At Risk từ task `blocked` escalate → At Risk cao hơn baseline; 0 High (B-01 held-out); Watch giữ ~T-15 (+T-12 nếu chưa bị đè). **Số chính xác đổi theo ngày chạy → RE-COUNT trên live trước phiên chấm** (đừng chốt cứng con số trong doc). Sau paste U-01 + auto-commit B-01: **1 card HIGH** *"Trang Thể lệ & FAQ chưa live"* lên đầu.

## 7. R07 — luật "task quá hạn" *(không đổi — Nam duyệt CR-013)*

**Lỗ hổng:** R01–R06 chỉ bắt việc bị chặn. Task quá hạn, chưa done, **không ai chặn** thì lọt lưới. **R07: task quá hạn chưa done, kể cả không có blocker → mức `high`.** Lý do chọn `high`: việc bị chặn còn có lý do và người để hỏi; việc trễ mà không ai chặn là **bỏ quên** — bỏ quên mới giết deadline. Chi tiết `03_risk_rule_matrix.md §R07`.

**"Cảnh báo" = risk card trên Pulse**, không gửi thông báo / không escalate (guardrail MVP.md). Báo cấp trên là việc của người sau khi thấy card.

*(Kịch bản VAIC hiện KHÔNG seed sẵn task quá-hạn-không-blocker cố định; ca R07 kiểm bằng cách backdate deadline một task về `T-2` khi cần chứng minh, hoặc để deadline gấp trôi qua ngày. Luật vẫn chạy — có unit test ở `test_rules.py`.)*

## 8. Câu hỏi cho Memory Search — TIẾNG VIỆT (theo `_memory_qa` của seed)

DoD BTC: **≥5 câu có source + 1 câu không có bằng chứng phải từ chối.** Ngôn ngữ: **tiếng Việt** (dữ liệu mẫu tiếng Việt → hỏi tiếng Việt cho khớp; hỏi tiếng Anh trên dữ liệu Việt bị từ chối oan).

**Câu trả lời được TỪ SEED (đủ DoD kể cả khi chưa chạy màn paste sống):**

| # | Câu hỏi | Trả lời từ | Nguồn trỏ về |
|---|---|---|---|
| Q2 | *"Tại sao chọn FPT Tower làm địa điểm D-Day?"* | D-01 | M-01 / D-01 / U-18 (3 citation) |
| Q3 | *"Ai phụ trách trang Thể lệ & FAQ?"* | T-04 (Tùng) | U-05 |
| Q4 | *"Cơ cấu hỗ trợ di chuyển cho đội thi thế nào?"* | D-05 | M-04 |
| Q5 | *"Vì sao quy mô đội thi 2–6 người?"* | D-03 | M-05 |
| Q7 | *"Tiêu chí chọn Ambassador là gì?"* | (từ nguồn) | M-08 |

**Câu "đinh" cho demo** (chạy SAU màn paste sống — trước đó B-01 chưa tồn tại):

| # | Câu hỏi | Trả lời từ | Điều kiện |
|---|---|---|---|
| Q1 ⭐ | *"Điều gì đang chặn truyền thông đăng ký sớm?"* | U-04 / U-08 / U-15 **(+B-01 sau paste)** | Trước paste: ghép được từ 3 mảnh ẩn; sau paste B-01: có blocker rõ chặn 3 việc |

**Câu KHÔNG có bằng chứng (bắt buộc theo DoD — cùng hình thức, khác chỗ có evidence):**

| # | Câu hỏi | Kỳ vọng |
|---|---|---|
| **Q6** | *"Vì sao hạn đăng ký sớm là 18/06 mà không phải cuối tháng 6?"* | **PHẢI TỪ CHỐI** — D-02 `rationale=null`, M-03 chỉ ghi mốc không ghi lý do → *"Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."* |
| **Q8** | *"Ngân sách truyền thông của BTC bao nhiêu?"* | **KHÔNG bịa số** — seed không có con số ngân sách vận hành nội bộ (tiền chỉ ở cơ cấu công khai: 10/5/3 triệu Launch Your Journey, tổng giải 1,6 tỷ). Phải no-evidence. |

**Q6 + Q8 là hai câu quan trọng nhất.** Đặc biệt cặp **Q-A vs Q-B (demo moment 4):** Q-A *"Tại sao chọn FPT Tower?"* → trả lời + citation; Q-B *"Tại sao hạn 18/06?"* → từ chối. Cùng hình thức, chỉ khác chỗ có/không bằng chứng — luận điểm khác biệt của sản phẩm.

---

## 9. UAT — 12 ca, map thẳng vào bảng chấm BTC

Chạy trên **live URL**. Ghi pass/fail từng ô. **Re-seed máy sạch trước phiên chấm** để số khớp thiết kế.

| # | Ô DoD | Cách kiểm | Pass khi | Kết quả |
|---|---|---|---|---|
| UAT-01 | Live URL mở từ mạng ngoài | Mở `aiv-nexus.vaic.matbao.ai` bằng 4G | Trang lên, không lỗi cert | ☐ |
| UAT-02 | Repo public, không lộ key | Mở repo bằng cửa sổ ẩn danh; tìm `.env`, `api_key`, `token` | Vào được, không thấy key | ☐ |
| UAT-03 | Seed tự nạp | Chạy `make reset` trên máy sạch | Sau seed: **34 nguồn · 20 task (3 done) · 5 blocker · 6 decision · 8 person · 4 team** (U-01/B-01 để dành demo sống). Sau UAT-04: +1 nguồn, +1 blocker, +1 task | ☐ |
| UAT-04 | Paste → extract → **auto-commit** → DB *(CR-015 — bỏ bước review/confirm)* | Paste **U-01** (giọng Vy, trang Thể lệ chặn 3 việc); xem máy trích; record hợp lệ **tự lưu**, không còn nút Confirm | Ra đúng B-01 (`external_dependency`, `affected_work` = 3 việc ngăn cách `";"`, dependency Tùng) + task liên quan; F5 vẫn còn; Pulse mọc card **HIGH** (R02+R06); màn hậu kiểm sửa/xóa được record vừa lưu | ☐ |
| UAT-05 | Pulse ≥3 risk card | Mở Pulse | ≥3 card; mỗi card có evidence + next action | ☐ |
| UAT-06 | Blocker dependency liên team + suggested action | Tìm card B-01 | Ghi rõ chặn **3 việc** của **3 người**, mức `high`, có đề xuất hành động | ☐ |
| UAT-07 | Tạo follow-up action có owner + deadline | Từ card bấm "Tạo việc cần làm" | Lưu được, gắn đúng card | ☐ |
| UAT-08 | Search ≥5 câu có source | Hỏi **Q2–Q5, Q7** (đều từ seed) | Cả 5 trả lời đúng, mỗi câu có source card bấm về được nguồn | ☐ |
| UAT-09 | No-evidence refusal | Hỏi **Q6** ("vì sao hạn 18/06") và/hoặc **Q8** ("ngân sách truyền thông") | Trả đúng *"Chưa tìm thấy bằng chứng phù hợp…"* — **không bịa** | ☐ |
| UAT-10 | Audit log | Sau UAT-04 và UAT-07, mở audit | Có bản ghi extraction **auto-commit** *(CR-015)* và "action created"; thao tác hậu kiểm cũng có bản ghi | ☐ |
| UAT-11 | LLM gọi thật | Chạy 1 ca bypass cache | Audit lưu provider + request-id thật (Gemini theo CR-017; FPT khi có key) | ☐ |
| UAT-12 | README đủ | Đọc README | Có: kiến trúc · cách chạy · biến môi trường · luồng demo · kế hoạch pilot | ☐ |

**Luật chấm:** fail là fail, không sửa ca cho pass. Ca fail → hoặc là bug, hoặc là ca sai — báo Nam, không tự nới. Card **đúng luật** xuất hiện ngoài danh sách kỳ vọng (vd task `blocked` lên At Risk theo CR-030) **không tính fail** — chỉ tính fail khi thiếu card kỳ vọng hoặc card sai luật/sai evidence.

**Khi pitch:** chỉ nói số đo được. Ví dụ *"12/12 ô đạt"* hoặc *"10/12, hai ô còn thiếu là X và Y"* — **không** làm tròn lên.

---

## 10. Việc còn để mở

1. **Nội dung/wording seed** — Phượng đã duyệt khi swap CR-029; đọc lại từng nguồn như người thật nếu chỉnh giọng.
2. **`07_vaic_story.json` có 1 metadata `_note` STALE** (còn ghi "STAGING nằm trong subdir, loader CHƯA nạp") — file thực đã ở gốc `fixtures/seed/` và ĐANG được nạp. Nhờ **Lâm** (chủ vùng seed) sửa 1 dòng note đó cho khỏi gây hiểu nhầm. *(Không ảnh hưởng hành vi — chỉ là chú thích.)*

---

## Kế thừa (phiếu BA sáng 17/07 + CR-013/014/015/029/030)

| Quyết định | Số hiệu | Trạng thái |
|---|---|---|
| So hạn theo NGÀY, không theo giờ | CR-013 | ✅ §2 |
| Seed được backdate / task seed thẳng | CR-014 | ✅ §2 |
| Paste sống → **auto-commit** (không còn Confirm) → Pulse | CR-015 | ✅ §3, UAT-04 |
| R07 task quá hạn = `high` | CR-013 | ✅ §7 |
| Swap kịch bản 04_workshop → 07_vaic_story | CR-029 | ✅ toàn bộ bản này |
| R01 áp cả task bị chặn → At Risk | CR-030 | ✅ §6 |
| AI không tự xác lập quyết định | BA-D-011 | ✅ §4 (Ban điều hành chốt; D-02 null) |
