# 01 — Glossary & định nghĩa Blocker

**Chủ:** BA Đinh Thị Ngọc Phượng · **Ngày:** 2026-07-17 · **Trạng thái:** ✅ Nam duyệt 18/07 — KHÓA (đổi phải qua CR)
**Nguồn:** `docs/VAIC/MVP.md` BA-P0.1 + BA-P0.2 · không đổi trừ bug nghiêm trọng hoặc CR mới.

Mọi người dùng đúng thuật ngữ trong file này: AI Dev viết prompt theo đây, Backend đặt tên bảng theo đây, UI hiện chữ theo `04` (wording).

> **⚠️ CẬP NHẬT ĐỒNG BỘ HỆ THỐNG (2026-07-19) — sync theo code đang chạy, chờ Phượng duyệt wording.**
> §2 và §6 đã sửa theo **CR-015** (bỏ human confirm → auto-commit; `draft` giờ = record fail-validate, không phải bản chờ người bấm). Thêm ghi chú **id là UUID** (CR-016) và **task người tạo tay** (CR-031/032). Việc này CR-015 §Impact giao Phượng nhưng chưa làm; nay sync để doc khớp code — nội dung/wording cuối vẫn thuộc quyền BA.

---

## 1. Năm entity

| Entity | Là gì | Field tối thiểu |
|---|---|---|
| `SourceDocument` | Update hoặc biên bản họp **gốc** — bất biến, không ai sửa được | `id`, `type`, `content`, `author`, `team`, `created_at` |
| `Task` | Một việc theo dõi được | `title`, `status`, `owner`, `team`, `deadline`, `source_quote`, `description`, `start_at` |
| `Blocker` | Điều kiện đang ngăn **một hoặc nhiều** việc cụ thể tiến hành/hoàn tất (CR-012) | `title`, `type`, `affected_work` (**1..n việc, nối bằng `"; "`**), `owner_or_dependency`, `deadline`, `source_quote` |
| `Decision` | Lựa chọn đã chốt + lý do | `title`, `rationale`, `decided_by`, `decided_at`, `source_quote` |
| `Action` | Việc follow-up sinh ra sau khi thấy blocker | `title`, `assignee`, `due_date`, `linked_blocker`, `description` |

> **id là UUID (CR-016).** Mọi PK/FK là chuỗi UUID (không phải số) xuyên tầng DTO/API/FE. Cột chi tiết + các cột kỹ thuật (`content_hash`, `deadline_at`, `last_update_at`, `confirmed_at/by`, audit `provider`/`request_id`…) xem `backend/app/models.py` — **vênh thì models.py thắng**, bảng này chỉ ở mức nghiệp vụ.

**`source_quote` bắt buộc** cho mọi Task / Blocker / Decision **do AI trích ra** — phải là đoạn chữ **có thật** trong `SourceDocument`. Không trích được → không được tạo record. Bất biến này enforce ở **extraction contract** (pydantic đòi `source_quote: str`).

**Task người tạo tay (CR-031/032):** ngoài task AI trích, người dùng tạo/sửa task trực tiếp qua form (`POST /tasks`, `PATCH /records/tasks`). Task tạo tay:
- **không** cần `source_quote` (người nhập là nguồn sự thật) → cột `tasks.source_quote` ở DB là **NULLABLE**; blocker/decision vẫn NOT NULL. Bất biến "fact AI phải có quote" **không đổi** — chỉ nới ở tầng DB cho task tay.
- vào thẳng `state='confirmed'` (không qua draft), `status` mặc định `todo` (form không có field trạng thái).
- có thêm `description` (mô tả) + `start_at` (ngày bắt đầu). AI **không** trích 2 field này; extraction contract giữ nguyên.

`Action` do **người** nhập → **không** cần `source_quote`; có thêm `description` (CR-034).

## 2. Enum

```text
Task status:     todo | in_progress | blocked | done
Blocker type:    external_dependency | approval | resource_access | capacity | partial
Risk level:      watch | at_risk | high
Source type:     status_update | meeting_note | volunteer_briefing
Record state:    draft | confirmed
```

**Ngữ nghĩa `state` theo CR-015 (auto-commit — KHÔNG còn người bấm Confirm):**
- `confirmed` = record AI trích **hợp lệ** (qua schema validate **+** có `source_quote` thật trong nguồn) → **hệ thống auto-commit** thẳng vào memory + Pulse/Search ngay; `confirmed_by = system:auto`. Task người tạo tay cũng vào thẳng `confirmed`.
- `draft` = record **fail validate hoặc thiếu quote** → **vẫn không vào Pulse/Search** (giữ như cũ).
- Giám sát con người chuyển từ **tiền kiểm (gate bấm Confirm)** sang **hậu kiểm**: người sửa/xóa record sau khi đã vào memory; audit ghi cả auto-commit lẫn thao tác hậu kiểm. Read-back + idempotent commit giữ nguyên.

**`draft` không bao giờ vào Pulse hay Memory Search.** (Điều kiện chạy rule vẫn: chỉ `confirmed`.)

---

## 3. Định nghĩa Blocker

> **Blocker là một điều kiện được nêu rõ trong nguồn, hiện đang ngăn một HOẶC NHIỀU công việc/phần việc cụ thể bắt đầu, tiếp tục hoặc hoàn tất. Điều kiện đó phải liên kết được với ít nhất một work item và phải có source quote.**

**Bốn luật kèm theo:**

1. **Chặn một phần = chặn.** Nhị phân, không có mức độ. *"Làm được 70%, phần cuối chờ bên C"* → **là blocker**, nhãn `partial`.
2. **Ai nắm điều kiện cũng được.** Bên khác giữ, hay **chính người phụ trách** tự kẹt (bận, quá tải) — đều tính. Ca tự kẹt vào nhãn `capacity`.
3. **Phải chỉ được vào câu chữ trong nguồn.** Không có câu nào để trích → không phải blocker.
4. **Một blocker chặn nhiều việc → MỘT phiếu (CR-012).** Một điều kiện (vd "poster chưa xong") chặn 3 việc → ghi **một** record blocker, ô `affected_work` liệt kê cả 3 việc nối bằng `"; "` — **không** tách thành 3 blocker trùng. Luật R02 đếm số việc theo dấu `";"` để biết một thứ đang chặn mấy việc.

**Nguồn sinh blocker (CR-012):** blocker chỉ được trích từ update của volunteer / biên bản họp (`status_update`, `meeting_note`, `volunteer_briefing`). **Không** lấy từ tài liệu team khác. Team khác (vd Design) chỉ xuất hiện với vai **người bị chờ (dependency owner)** được volunteer nhắc tới, không phải nguồn dữ liệu.

### Quy tắc deadline *(đổi so với phiếu BA sáng 17/07 — theo MVP.md/CR-011)*

- **Không cần deadline** để xác định có phải blocker hay không.
- Deadline gần → **tăng risk level**, không phải điều kiện cần.
- Thiếu deadline → gắn **cần làm rõ**, **không** tự đánh `high`.

### Bảng phân loại

| Tình huống | Nhãn | Có phải blocker? |
|---|---|---|
| Chờ team khác bàn giao asset để mở form | `external_dependency` | ✅ |
| Chờ lead phê duyệt form/ngân sách | `approval` | ✅ |
| Thiếu quyền truy cập tài liệu/công cụ | `resource_access` | ✅ |
| Owner không tiếp tục được vì quá tải / xung đột ưu tiên, **có ảnh hưởng rõ đến task** | `capacity` | ✅ |
| Xong một phần, phần cuối còn chờ dependency | `partial` | ✅ |
| *"Em thấy lo, nhiều việc quá"* | `risk_or_concern` | ❌ |
| *"Cái này đang vướng"* — không rõ chặn việc gì | `insufficient_evidence` | ❌ |

⚠️ **Hai nhãn cuối KHÔNG nằm trong enum `Blocker type`** → chúng **không tạo record Blocker**. Xử lý: xem §5.

---

## 4. Mười ví dụ để test prompt

Bối cảnh: workshop cộng đồng AIV. Dùng đúng bộ này chấm extraction — yêu cầu **10/10** mới cho qua.

### Năm ca LÀ blocker

| # | Text nguồn | Nhãn | Chặn việc gì |
|---|---|---|---|
| B1 | *"Form đăng ký chưa mở được vì còn chờ poster final từ team Design."* | `external_dependency` | Mở form đăng ký |
| B2 | *"Ngân sách in ấn em gửi chị Hà duyệt từ thứ 2 mà chưa thấy phản hồi, nên chưa đặt in được."* | `approval` | Đặt in tài liệu |
| B3 | *"Em chưa export được danh sách volunteer vì chưa có quyền vào sheet của team Vận hành."* | `resource_access` | Export danh sách volunteer |
| B4 | *"Banner hạn thứ Năm mà em chưa làm, tuần này em bận thi cuối kỳ."* | `capacity` | Làm banner |
| B5 | *"Bài đăng viết xong 70% rồi, còn phần thông tin diễn giả thì chờ team Nội dung chốt."* | `partial` | Hoàn tất bài đăng |

### Năm ca KHÔNG phải blocker

| # | Text nguồn | Là gì | Vì sao không phải blocker |
|---|---|---|---|
| N1 | *"Em thấy hơi lo, tháng 8 nhiều việc quá."* | `risk_or_concern` | Không có việc cụ thể nào đang đứng |
| N2 | *"Cái vụ workshop đang vướng gì đó."* | `insufficient_evidence` | Không rõ chặn việc gì, không liên kết được work item |
| N3 | *"Đã gửi email mời 8 diễn giả xong hôm qua."* | `completed_items` | Việc đã xong |
| N4 | *"Tuần này em làm xong kế hoạch truyền thông, hạn thứ Sáu nhé."* | `Task` (todo) | Đang chạy bình thường, không có gì chặn |
| N5 | *"Team chốt tổ chức offline vì số đăng ký vượt 200."* | `Decision` | Là quyết định, không phải điều kiện chặn |

**B4 là ca đáng chú ý nhất:** người phụ trách **tự kẹt**. Vẫn là blocker (nhãn `capacity`) — theo luật 2. Đây là loại hay làm trễ deadline nhất mà hệ thống cũ bỏ sót.
**N1 vs B4:** cùng là "bận/quá tải", nhưng B4 **chỉ ra việc cụ thể đang đứng** (banner) còn N1 thì không → đó là ranh giới.

---

## 5. `risk_or_concern` và `insufficient_evidence` đi đâu

Hai nhãn này có trong bảng phân loại §3 nhưng **không nằm trong enum `Blocker type`** → **không tạo record Blocker**.

**Chốt: cả hai → `missing_information[]`.** Hiện ở màn Inbox dạng *"máy thấy chỗ này chưa rõ"*, người đọc tự quyết có làm gì không. Không tạo Blocker, không vào Pulse, không vào Search.

Lý do: giữ đúng định nghĩa §3 — không liên kết được work item thì không phải blocker. Nhưng cũng không vứt đi, vì *"cái này đang vướng gì đó"* có thể là blocker thật chưa nói rõ; để người ngó rồi hỏi lại.

> Mặc định do Claude đề xuất, BA không phản đối. Lật lại được trước khi Nam duyệt; sau đó khóa.

---

## 6. Ba luật bảo toàn (không được vi phạm)

1. **AI không tự bịa fact — auto-commit vẫn có 4 lớp chặn (CR-015).** Không còn gate người bấm Confirm, nhưng record AI chỉ auto-commit khi qua **schema validate + có `source_quote` thật trong nguồn**; sai/thiếu quote → `draft`, không vào memory. Bốn lớp giữ độ tin: (a) schema validate, (b) quote phải có thật trong source, (c) no-evidence refusal ở Search, (d) audit + hậu kiểm sửa/xóa. AI **không** tự gửi message / tự giao việc.
2. **Không có nguồn thì không nói.** Fact nào AI trích ra cũng phải có `source_quote`; không rõ → `null` + `missing_information`, **cấm đoán**. *(Task người tạo tay là ngoại lệ có chủ đích: người nhập là nguồn, xem §1.)*
3. **`draft` không vào Pulse/Search.** Chỉ `confirmed` mới được coi là trí nhớ tổ chức.

---

## Ghi chú kế thừa từ phiếu BA sáng 17/07

| Quyết định | Số hiệu | Trạng thái |
|---|---|---|
| Chặn một phần = chặn | BA-D-005 | ✅ giữ nguyên |
| Lưới rộng — ca tự kẹt vẫn nêu | BA-D-005 | ✅ giữ, thành nhãn `capacity` |
| Non-blocker: than phiền / lo lắng / không có căn cứ | BA-D-005 | ✅ giữ, thành `risk_or_concern` + `insufficient_evidence` |
| **Phải có deadline mới block được** | BA-D-005 | ❌ **bị đảo** bởi MVP.md/CR-011 — deadline giờ chỉ tăng risk |
| AI không được tự xác lập quyết định | BA-D-011 | ✅ giữ — `Decision.decided_by` lấy từ nguồn, không suy |
| Blocker đã confirm vẫn là suy luận | BA-D-006 | ✅ giữ — Pulse tách risk card khỏi confirmed facts |

---

## BA chấm extraction — 10 ví dụ §4 (Phượng, 18/07)

**Kết quả: 10/10 ĐẠT.** Chấm trên Gemini thật (prompt `extract_update` v1.5.1), đối chiếu nội dung máy trích thực tế (không chỉ pass/fail cấu trúc).

- **5 ca blocker:** loại gán đúng hết — B1 `external_dependency`, B2 `approval`, B3 `resource_access`, **B4 `capacity`** (ca tự-kẹt, khó nhất, máy bắt đúng), B5 `partial`. `affected_work` đúng việc, `source_quote` verbatim (gate cứng).
- **5 ca non-blocker:** cả 5 KHÔNG tạo blocker; N1/N2 ghi lý do vào `missing_information` đúng chuẩn.

**3 điểm nhỏ — không chặn, chuyển Đông chỉnh nếu rảnh (không sửa trước freeze cũng được):**
1. Prompt hay đưa "thiếu tên tác giả/team" vào `missing_information` (B2/B3/N4) — nhiễu; author/team đến từ ô riêng của SourceDocument, không phải từ câu chữ. Đề nghị prompt bỏ cảnh báo loại này.
2. Nhất quán tên người duyệt: ví dụ B2 (file 01) dùng "chị Hà" nhưng "chị Hà" là Design Lead trong seed; người duyệt ngân sách nên thống nhất (Mai). Sửa khi duyệt seed.
3. Tiêu đề B4 máy đặt "Em bận thi cuối kỳ" hơi thân mật cho một tiêu đề công việc — polish tùy chọn.

**Chốt:** đủ điều kiện dùng prompt v1.5.1 cho demo. — BA Đinh Thị Ngọc Phượng, 2026-07-17→18
