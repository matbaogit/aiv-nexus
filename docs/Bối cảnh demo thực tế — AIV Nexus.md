<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Bối cảnh demo thực tế — AIV Nexus

Dùng **một chương trình giả lập, bám sát hoạt động thật của AI for Vietnam**: tổ chức workshop/đào tạo GenAI, vận hành bằng nhiều workstream và tình nguyện viên, không dùng dữ liệu nội bộ thật. AIV công khai có các mảng training, conference/workshop, community và tuyển volunteer hỗ trợ sự kiện quy mô lớn.[^1][^2][^3][^4]

> **Lưu ý pitch:** Đây là *demo data mô phỏng vận hành AIV-like*, không phải dữ liệu vận hành nội bộ thật của Foundation.

***

## 1. Chương trình demo

### Tên chương trình

# **AIV GenAI Community Workshop — Hà Nội**

### *Hands-on GenAI for Community Builders*

| Trường | Giá trị demo |
| :-- | :-- |
| **Program code** | `AIV-GACW-HN-2026` |
| **Mục tiêu** | Tổ chức workshop 1 ngày giúp 120–150 người tham gia thực hành prompt engineering, workflow GenAI và use case cộng đồng |
| **Hình thức** | Offline, hands-on, có check-in volunteer |
| **Địa điểm** | Trung tâm đổi mới / không gian sự kiện tại Hà Nội *(venue partner demo)* |
| **Ngày sự kiện** | **Thứ Bảy, 15/08/2026** |
| **Check-in** | 08:00–08:45 |
| **Workshop** | 09:00–16:30 |
| **Đối tượng** | Sinh viên, young professional, community organizer quan tâm GenAI |
| **Cap đăng ký** | **150 người** |
| **Volunteer on-site** | 12 người: check-in, room support, media, tech support |

### Vì sao bối cảnh này “đúng AIV”

- AIV có training/workshop GenAI công khai.[^2][^3]
- AIV vận hành có volunteer và có tuyển TNV on-site cho sự kiện AI.[^4][^1]
- Có nhiều team phối hợp: content, community, design, ops, partnership.
- Dễ tạo **dependency thật**: poster → form → roster → training → event readiness.
- Không đụng data nhạy cảm kiểu ViGen contributor/partner contract.

***

## 2. Cấu trúc team \& người (tên giả)

### Workstreams

| Team | Mã | Trách nhiệm chính |
| :-- | :-- | :-- |
| **Program / Training** | `PROG` | Agenda, session design, speaker brief, slide nội dung |
| **Community** | `COMM` | Landing page, registration form, tuyển attendee \& volunteer |
| **Design / Marketing** | `DESN` | Poster, social assets, visual template |
| **Partnership** | `PART` | Venue, sponsor, speaker logistics |
| **Operations** | `OPS` | Run-of-show, volunteer shift, check-in, logistics |
| **Volunteers** | `VOL` | Check-in, room helper, media, tech support |

### People seed (không dùng tên thật)

| ID | Tên giả | Role | Team |
| :-- | :-- | :-- | :-- |
| P01 | Minh Anh | Program Lead | PROG |
| P02 | Khánh Linh | Community Lead | COMM |
| P03 | Đức Huy | Design Lead | DESN |
| P04 | Thu Trang | Partnership Lead | PART |
| P05 | Quang Hùng | Operations Lead | OPS |
| P06 | Ngọc Mai | Curriculum Volunteer | PROG |
| P07 | An Khang | Registration Volunteer | COMM |
| P08 | Bảo Châu | Design Volunteer | DESN |
| P09 | Nhật Minh | Check-in Volunteer Lead | VOL |
| P10 | Hà My | Ops Support Volunteer | OPS |


***

## 3. Timeline vận hành (để tạo timestamp data)

| Mốc | Ngày | Việc phải xong |
| :-- | :-- | :-- |
| Kickoff | 01/07 | Chốt mục tiêu workshop, audience, format |
| Agenda draft | 05/07 | Program xong outline session |
| Venue decision | 08/07 | Chọn offline HN + partner venue |
| Cap registration | 10/07 | Chốt 150 slots |
| Poster brief | 12/07 | Design nhận brief final |
| **Poster final** | **17/07** | Asset sẵn để mở form \& truyền thông |
| Open registration | 18/07 | Community mở form |
| Volunteer recruitment close | 25/07 | Chốt 12 TNV |
| Roster \& shift | 28/07 | Ops phân ca |
| Volunteer briefing | 05/08 | Training check-in/process |
| Final run-through | 12/08 | Rehearsal |
| Event day | 15/08 | Workshop |

### “Hôm nay” trong demo

Đặt demo time-travel:

> **Hôm nay = Thứ Sáu, 17/07/2026, 14:30**
> Poster final lẽ ra phải xong hôm nay để mở form ngày mai.

Đây là điểm tạo **blocker nóng** cho Radar.

***

## 4. Câu chuyện xuyên suốt (core narrative)

### Chuỗi dependency chính

```text
Poster final (Design)
        ↓
Registration form + social announcement (Community)
        ↓
Attendee pipeline + volunteer recruitment (Community)
        ↓
Volunteer roster & shift (Operations)
        ↓
Check-in training (Ops + Volunteers)
        ↓
Event readiness (15/08)
```


### Xung đột vận hành

1. **Design** chưa bàn giao poster final.
2. **Community** không mở form vì thiếu visual chuẩn brand.
3. **Ops** chưa chốt roster buổi chiều vì form volunteer chưa duyệt xong.
4. **Program** đã xong outline, nhưng slide template còn chờ Design.
5. **Volunteer mới** không biết quy trình check-in / escalate khi attendee không có tên.

→ Lead phải “lắp ghép” context từ chat/update mỗi tuần.
→ AIV Nexus chứng minh: extract → flag blocker → search context.

***

## 5. Quyết định đã chốt (Decision Memory)

| Decision ID | Quyết định | Rationale | Source | Decided by | Date |
| :-- | :-- | :-- | :-- | :-- | :-- |
| D01 | Tổ chức **offline tại Hà Nội**, không full online | Ưu tiên networking + hands-on; venue partner hỗ trợ; audience HN tập trung | Meeting note M01 | Program Lead + Partnership | 08/07 |
| D02 | Giới hạn **150 đăng ký** | Sức chứa room + số volunteer check-in/ops; muốn giữ chất lượng hands-on | Meeting note M02 | Program + Ops | 10/07 |
| D03 | Check-in dùng **QR + list dự phòng giấy** | Tránh phụ thuộc mạng; walk-in xử lý bởi Ops Lead | Meeting note M03 | Ops Lead | 12/07 |
| D04 | Poster phải final trước khi mở form | Brand consistency + social campaign cần asset chuẩn | Status U11 / meeting | Community + Design | 12/07 |

### Câu hỏi Memory Search gắn decision

- “Why offline workshop?” → D01
- “Why cap at 150?” → D02
- “What is the check-in process?” → D03
- “Why is registration blocked by poster?” → D04 + blocker chain
- “Why did we choose sponsor X?” → **no evidence** (test guardrail)

***

## 6. Task board seed (12–15 task)

| Task ID | Title | Team | Owner | Status | Deadline | Note |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| T01 | Finalize workshop agenda v2 | PROG | Minh Anh | done | 05/07 |  |
| T02 | Confirm 3 speakers | PROG | Minh Anh | in_progress | 20/07 |  |
| T03 | Draft registration form content | COMM | Khánh Linh | done | 15/07 |  |
| T04 | Open registration form | COMM | An Khang | blocked | 18/07 | Chờ poster |
| T05 | Launch social announcement pack | COMM | Khánh Linh | blocked | 18/07 | Chờ poster |
| T06 | Deliver poster final | DESN | Đức Huy | in_progress | **17/07** | Core blocker |
| T07 | Deliver slide template | DESN | Bảo Châu | in_progress | 22/07 | Partial blocker for content packaging |
| T08 | Confirm venue run-of-show | PART | Thu Trang | in_progress | 25/07 |  |
| T09 | Approve volunteer application form | COMM | Khánh Linh | blocked | **17/07** | Approval blocker |
| T10 | Build volunteer roster afternoon | OPS | Quang Hùng | blocked | 20/07 | Chờ form duyệt + capacity |
| T11 | Prepare check-in kit (QR + paper list) | OPS | Hà My | todo | 10/08 |  |
| T12 | Volunteer briefing deck | OPS | Nhật Minh | todo | 05/08 |  |
| T13 | Package session handouts | PROG | Ngọc Mai | partial | 25/07 | Chờ slide template |
| T14 | Confirm F\&B for 150 pax | PART | Thu Trang | todo | 01/08 |  |
| T15 | Dry-run check-in flow | OPS | Quang Hùng | todo | 12/08 |  |


***

## 7. Blocker seed (đúng taxonomy)

| Blocker ID | Type | Title | Affected work | Dependency owner | Risk | Source |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| B01 | `external_dependency` | Chờ poster final từ Design | T04 Open form, T05 Social pack | Design Lead (Đức Huy) | **High** | U01 |
| B02 | `partial` | Slide template chưa xong | T13 Handouts packaging | Design Volunteer (Bảo Châu) | Watch | U02 |
| B03 | `approval` | Volunteer form chưa được Community Lead duyệt | T09, T10 roster | Community Lead | **At Risk** | U03 |
| B04 | `capacity` | Ops Lead chưa chốt roster vì đang chạy prep cho event khác | T10 roster | Ops Lead | At Risk | U04 |
| — | non-blocker | “Em lo tháng 8 nhiều việc” | Không work item cụ thể | — | — | U05 |

### Alert mong đợi trên Pulse (17/07 14:30)

1. **HIGH** — Poster final chặn registration + social (multi-impact).
2. **AT RISK** — Volunteer form chưa duyệt, ảnh hưởng roster.
3. **AT RISK/WATCH** — Capacity constraint ở Ops cho afternoon roster.
4. **WATCH** — Slide template partial block handouts.

***

## 8. Status updates mẫu (copy để làm seed)

### U01 — External blocker (core demo)

> **From:** Khánh Linh (Community Lead) · 17/07/2026 09:40
> “Team Community đã xong nội dung form đăng ký workshop. Tuy nhiên **chưa thể open form** vì đang **chờ poster final từ Design**. Nếu không có poster **trước 17:00 hôm nay**, kế hoạch mở đăng ký ngày mai và social announcement sẽ phải lùi.”

### U02 — Partial blocker

> **From:** Ngọc Mai (Curriculum Volunteer) · 16/07/2026 16:20
> “Nội dung 4 session hands-on đã draft xong khoảng 80%. **Phần đóng gói handout còn chờ slide template từ Design**, nên chưa gửi được cho speaker review.”

### U03 — Approval blocker

> **From:** An Khang (Registration Volunteer) · 17/07/2026 11:05
> “Form tuyển volunteer on-site đã dựng xong trên Google Form. **Đang chờ chị Khánh Linh approve** trước khi public. Nếu chiều nay chưa duyệt, Ops sẽ không đủ lead time để chốt ca chiều.”

### U04 — Capacity blocker

> **From:** Quang Hùng (Ops Lead) · 17/07/2026 13:10
> “Em **chưa chốt được volunteer roster buổi chiều** vì đang bị kéo sang prep logistics cho một session khác của AIV tuần này. Roster workshop 15/08 sẽ trễ nếu không có người support ops trước thứ Hai.”

### U05 — Non-blocker (không được extract thành blocker)

> **From:** Hà My (Ops Support) · 17/07/2026 10:15
> “Em thấy hơi lo, tháng 8 nhiều việc quá. Mọi người cố gắng lên nhé.”

### U06 — Insufficient evidence

> **From:** Bảo Châu · 16/07/2026 20:05
> “Cái poster đang hơi vướng, em update sau.”

### U07 — Completed only

> **From:** Minh Anh · 15/07/2026 18:00
> “Agenda v2 và learning outcomes 4 session đã finalize. Speaker brief đã gửi 3/3 speakers.”

### U08 — Multi-impact reminder

> **From:** Khánh Linh · 17/07/2026 14:05
> “Nhắc lại: **poster đang block 2 việc** — open registration và social pack. Community không thể chạy ads/organic nếu thiếu visual final.”

### U09 — Stale signal (task 3+ ngày không update)

> **From:** System/seed note · linked to T08
> Task “Confirm venue run-of-show” last update 13/07, owner Thu Trang, no new status since then.

### U10 — Deadline <48h

> **From:** Đức Huy · 17/07/2026 08:50
> “Poster đang ở vòng feedback cuối. Target bàn giao **hôm nay 17:00**. Nếu speaker photo chưa về kịp sẽ dùng placeholder approved.”

### U11 — Decision mention

> **From:** Minh Anh · 12/07/2026 11:30
> “Nhóm đã thống nhất **không mở form trước khi có poster final** để tránh brand inconsistency trên social.”

### U12 — Volunteer onboarding context

> **From:** Nhật Minh · 14/07/2026 19:40
> “Check-in flow dự kiến: QR code → đối chiếu list → phát name tag. Nếu attendee không có tên, escalate **Ops Lead Quang Hùng**, không tự thêm vào list.”

***

## 9. Meeting notes mẫu

### M01 — 08/07 — Format decision

> **Attendees:** Minh Anh, Thu Trang, Khánh Linh, Quang Hùng
> **Decision:** Workshop tổ chức **offline tại Hà Nội**.
> **Rationale:**
> 1) Hands-on cần hỗ trợ trực tiếp
> 2) Audience mục tiêu tập trung ở HN
> 3) Venue partner hỗ trợ không gian
> **Not chosen:** Full online — giảm networking value.

### M02 — 10/07 — Capacity decision

> **Decision:** Cap registration **150**.
> **Rationale:** Room capacity + tỷ lệ volunteer support cho hands-on; Ops không đảm bảo trải nghiệm nếu >150.

### M03 — 12/07 — Check-in SOP

> **Decision:** Check-in = QR + paper backup list.
> Walk-in / missing name → escalate Ops Lead.
> Volunteer không tự approve attendee ngoài list.

***

## 10. Actions seed (sau Radar)

| Action ID | Title | Assignee | Due | Linked blocker |
| :-- | :-- | :-- | :-- | :-- |
| A01 | Design Lead xác nhận ETA poster trước 17:00 | Đức Huy | 17/07 17:00 | B01 |
| A02 | Community Lead approve volunteer form | Khánh Linh | 17/07 16:00 | B03 |
| A03 | Assign ops support để chốt afternoon roster | Quang Hùng / Hà My | 20/07 | B04 |
| A04 | Design gửi slide template v1 cho Program | Bảo Châu | 22/07 | B02 |


***

## 11. Câu hỏi demo Memory Search

| \# | Câu hỏi | Expected source |
| :-- | :-- | :-- |
| Q1 | What is blocking registration opening? | U01/U08 + B01 + T04 |
| Q2 | Why did we choose offline workshop? | M01 / D01 |
| Q3 | Who owns the poster issue? | T06 / Đức Huy |
| Q4 | Why can’t Community launch social posts? | U08 dependency on poster |
| Q5 | Why is registration capped at 150? | M02 / D02 |
| Q6 | What should a check-in volunteer do if a name is missing? | M03 / U12 |
| Q7 | When was the poster blocker first raised? | earliest U01 timestamp |
| Q8 | Why did we select sponsor AlphaPay? | **No evidence** |


***

## 12. Persona đi xuyên demo 3 phút

1. **Khánh Linh (Community Lead)** paste U01 vào Inbox.
2. AI extract blocker “chờ poster”, affected: open form + social, deadline hôm nay.
3. Linh **Confirm**.
4. **Quang Hùng (Ops)** mở Pulse: thấy High risk multi-impact + At Risk roster.
5. Tạo action A01 cho Design Lead.
6. **Nhật Minh (Volunteer mới)** hỏi:
    - “Why offline?”
    - “Missing name at check-in thì sao?”
7. AI trả lời có source; hỏi “sponsor AlphaPay?” → no evidence.

***

## 13. Field chuẩn để anh đổ CSV nhanh

### `projects.csv`

```text
project_id,name,event_date,location,cap,status
AIV-GACW-HN-2026,AIV GenAI Community Workshop - Ha Noi,2026-08-15,Ha Noi,150,planning
```


### `source_documents` types

```text
status_update | meeting_note | volunteer_briefing
```


### Timestamp gợi ý

```text
2026-07-17T09:40:00+07:00  # U01
2026-07-17T14:05:00+07:00  # U08
2026-07-08T10:00:00+07:00  # M01
```


### Demo “now”

```text
2026-07-17T14:30:00+07:00
```


***

## 14. Câu pitch gắn bối cảnh

> AI for Vietnam thường chạy song song training, workshop và cộng đồng tình nguyện. Trong use case **AIV GenAI Community Workshop**, chỉ một asset như poster final cũng có thể chặn registration, social launch, volunteer roster và check-in readiness.
>
> AIV Nexus biến các update rời rạc của Community, Design và Ops thành shared memory có cấu trúc: nhìn thấy blocker xuyên team ngay trong ngày, và giúp volunteer mới tra được quyết định/quy trình mà không phải hỏi lại lead.

***

## 15. Việc anh làm data ngay từ bối cảnh này

1. Tạo 1 project + 5 team + 10 people như bảng trên.
2. Nhập 15 tasks T01–T15.
3. Nhập 12 updates U01–U12 đúng text.
4. Nhập 3 meeting notes M01–M03.
5. Nhập 4 blockers B01–B04 + 1 non-blocker U05.
6. Nhập 4 decisions D01–D04.
7. Nhập 4 actions A01–A04.
8. Gắn mọi object với `source_id` + `source_quote`.
9. Freeze “now” = `2026-07-17 14:30 +07`.
10. Chạy Pulse rule: phải ra đúng High cho poster multi-impact.

Nếu anh muốn, tin nhắn tiếp theo mình có thể xuất luôn **bộ CSV/JSON đầy đủ** (`teams`, `people`, `tasks`, `sources`, `blockers`, `decisions`) theo đúng schema này để import thẳng.
<span style="display:none">[^10][^11][^12][^13][^14][^15][^5][^6][^7][^8][^9]</span>

<div align="center">⁂</div>

[^1]: https://aiforvietnam.org/volunteering/

[^2]: https://aiforvietnam.org/training/

[^3]: https://aiforvietnam.org/

[^4]: https://www.instagram.com/p/DZ9eoBZiX7E/

[^5]: https://vic.nic.gov.vn/en

[^6]: https://www.vietnam.vn/en/tap-huan-ky-nang-su-dung-tri-tue-nhan-tao-mien-phi-cho-2-trieu-thanh-nien

[^7]: https://www.vietnam.vn/en/co-hoi-lam-chu-tri-tue-nhan-tao-voi-ai-for-impact-tai-bach-khoa-ha-noi

[^8]: https://www.facebook.com/groups/3509313972502431/posts/26547628704910965/

[^9]: https://www.vietnam.vn/en/cong-bo-cac-sang-kien-thuc-day-khoi-nghiep-ve-ai

[^10]: https://www.vietnam.vn/en/chuong-trinh-dao-tao-ai-danh-cho-tai-nang-tre-viet-nam-gstar-bootcamp

[^11]: https://www.vietnam.vn/en/phien-ban-thu-nghiem-dau-tien-he-sinh-thai-ai-viet-nam-du-lieu-mo-tieng-viet

[^12]: https://bebee.com/vn/jobs/volunteer-junior-curriculum-developer-ai-fluency-program-steam-for-vietnam-foundation--theirstack-684483328

[^13]: https://www.linkedin.com/posts/jotaguy_awsacademy-activity-7365654825671331842-Aaqf

[^14]: https://e.vnexpress.net/news/news/education/hanoi-university-vietnam-s-first-to-train-genai-engineers-4759305.html

[^15]: https://fundsforcompanies.fundsforngos.org/events/apply-now-google-for-startups-ai-bootcamp-vietnam/

