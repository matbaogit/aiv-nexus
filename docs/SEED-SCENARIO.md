# SEED SCENARIO — thiết kế dữ liệu demo

> **⚠ TRẠNG THÁI: ĐỀ XUẤT — CHỜ BA DUYỆT.**
> Tên team, tên người, sự kiện tháng 8 dưới đây là **dựng theo logic đề bài**,
> không phải bối cảnh AIV thật. BA (Phượng) thay bằng tên thật rồi mới seed.
>
> Cái đáng giữ là **cấu trúc**: ai chặn ai, ai im lặng lúc nào, bằng chứng rải ở
> đâu. Đổi tên thì demo vẫn chạy; đổi cấu trúc thì demo sập.

Trả lời Q2 / Q3 / Q6 trong [`BRD.md` §8](./BRD.md#8-ẩn-số-cần-ba-chốt).

---

## Nguyên tắc số 1 — seed là kịch bản demo mã hoá thành dữ liệu

Không phải "tạo dữ liệu mẫu cho giống thật". Là **thiết kế ngược từ 4 khoảnh khắc
demo**: mỗi khoảnh khắc cần một cái bẫy gài sẵn trong data. Bẫy không tự xuất
hiện — phải cố ý đặt.

---

## Q3 — Bối cảnh: 4 team & con người

**Sự kiện trục**: *AIV Workshop 15/08/2026* — mọi task, blocker, decision đều
xoay quanh nó. Có một trục thời gian duy nhất thì mọi rule đều có chỗ bấu.

**"Hôm nay" trong seed = 18/07/2026** (ngày demo CP2). Mọi mốc tính ngược từ đây.

| Team | Việc | Người | Vai |
| :-- | :-- | :-- | :-- |
| **Design & Content** | Poster, ấn phẩm, nội dung | Ngọc | 🟣 **Volunteer** |
| | | Hà | Lead (staff) |
| **Marketing** | Fanpage, email mời, truyền thông | Minh | Lead (staff) |
| | | Khoa | 🟣 Volunteer |
| **Operations** | Địa điểm, in ấn, hậu cần | Tuấn | Lead (staff) |
| | | Linh | 🟣 Volunteer |
| **Partnership** | Sponsor, đối tác | Trang | Lead (staff) |
| | | Bảo | 🟣 Volunteer |

4 team · 8 người · **4 volunteer / 4 staff** — đủ để rule 4 phân ngưỡng
(volunteer 3 ngày ≠ staff) mà vẫn nhớ hết mặt khi demo.

> **Vì sao người giữ nút thắt phải là volunteer (Ngọc)**: nó ghép đúng hai
> painpoint của đề bài vào một khoảnh khắc — *rotating volunteer base* + *blockers
> surface late*. Volunteer không phải "người lười", chỉ là người **không có ngữ
> cảnh để biết mình đang chặn ai**. Đó là điều nên nói thẳng khi pitch.

---

## Trái tim: BLOCKER ẨN cắt ngang 4 team

```mermaid
flowchart LR
    subgraph D["🎨 Design & Content"]
        P["📌 Thiết kế poster<br/><b>Ngọc (volunteer)</b><br/>due 20/07 · còn 2 ngày<br/>🔴 im lặng từ 15/07 = 3 ngày"]
    end
    subgraph M["📣 Marketing"]
        T1["Đăng teaser fanpage<br/>Khoa · due 22/07"]
    end
    subgraph O["📦 Operations"]
        T2["In standee + backdrop<br/>Linh · due 25/07"]
    end
    subgraph PA["🤝 Partnership"]
        T3["Gửi proposal sponsor<br/>(cần poster kèm)<br/>Bảo · due 23/07"]
    end

    P -->|"chặn"| T1
    P -->|"chặn"| T2
    P -->|"chặn"| T3

    R["🚨 Rule 1 STALE_NEAR_DEADLINE<br/>+ Rule 2 DEPENDENCY_CHOKEPOINT<br/>= severity HIGH"]
    P -.-> R
    T1 -.-> R
    T2 -.-> R
    T3 -.-> R

    classDef alert fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef vol fill:#f3e8ff,stroke:#9333ea,color:#4c1d95
    class R alert
    class P vol
```

### Vì sao con người KHÔNG thể thấy, mà hệ thống thì thấy

Đây là phần phải thiết kế cực kỹ. **Không update nào được phép nói "tôi đang bị
chặn"** — nói ra là mất sạch tính "ẩn", radar thành thừa.

Bằng chứng phải **có thật nhưng rải rác**, mỗi mảnh nằm ở một update khác nhau,
một ngày khác nhau, một team khác nhau:

| Ngày | Ai | Update nói gì | Mảnh ghép |
| :-- | :-- | :-- | :-- |
| 15/07 | **Ngọc** (Design) | *"Poster đang làm, tuần này xong nha mn"* | 🟣 Lạc quan. **Rồi im bặt.** |
| 16/07 | **Khoa** (Marketing) | *"...teaser thì chờ poster xong đã, còn lại ok hết"* | 🧩 Nhắc *thoáng qua*, cuối câu |
| 17/07 | **Bảo** (Partnership) | *"Proposal xong phần nội dung rồi, đợi có poster là gửi được"* | 🧩 Mảnh 2 |
| 17/07 | **Linh** (Operations) | *"Nhà in báo cần file trước 25/7, mình đang chờ bên design"* | 🧩 Mảnh 3 |

**Không ai đọc cả 4 update này.** Khoa chỉ đọc kênh Marketing. Linh chỉ lo in ấn.
Bảo lo sponsor. Hà (lead Design) thấy Ngọc bảo "tuần này xong" nên yên tâm.

Ghép 4 mảnh lại mới ra bức tranh: **một volunteer im lặng 3 ngày đang chặn 3 team
trước một deadline còn 2 ngày.** Con người không ghép được vì không ai đọc hết cả
4 kênh. Hệ thống ghép được vì nó đọc tất.

> **Đây chính là câu chốt của pitch**, và nó lặp lại đúng nguyên văn đề bài:
> *"coordination depends on a handful of people who hold the whole picture in
> their heads"* — AIV Nexus **là** cái bức tranh toàn cảnh đó, nhưng nằm trong hệ
> thống chứ không nằm trong đầu ai.

---

## Q2 — Bốn demo moment

Bốn khoảnh khắc, một mạch truyện: **cấu trúc hoá → phát hiện → hành động → trí
nhớ**. Video ≤5' nên chia ~60-70s mỗi moment.

```mermaid
flowchart LR
    M1["<b>1 · CẤU TRÚC HOÁ</b><br/>Chữ tự do → dữ liệu<br/><i>~60s</i>"]
    M2["<b>2 · BLOCKER ẨN</b><br/>Không ai khai, hệ thống thấy<br/><i>~80s · ĐỈNH</i>"]
    M3["<b>3 · HÀNH ĐỘNG</b><br/>Alert → follow-up 1 click<br/><i>~50s</i>"]
    M4["<b>4 · TRÍ NHỚ + TỪ CHỐI</b><br/>Có nguồn thì trả, không thì nhận không biết<br/><i>~90s</i>"]
    M1 --> M2 --> M3 --> M4
    classDef peak fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class M2 peak
```

### Moment 1 — Từ chữ tự do thành dữ liệu (~60s)

Dán update thật lộn xộn của Linh (viết vội, có teencode, có nhiễu):

> *"nhà in báo cần file trước 25/7 ko là ko kịp. mình đang chờ bên design. À
> venue thì chốt hội trường B rồi nhé, sức chứa 120. tuần sau ký hợp đồng."*

**Chỉ ra**: 1 đoạn text → tách ra task (ký hợp đồng venue), decision (chốt hội
trường B), dependency (chờ design). Mỗi item có **source_quote** trỏ đúng đoạn
gốc + confidence. Reject thử 1 item → confirm.

**Câu thoại**: *"AI đề xuất, người quyết. AI không bao giờ tự ghi vào dữ liệu tổ
chức."*

### Moment 2 — Blocker ẩn ⭐ ĐỈNH (~80s)

Mở Operations Pulse → alert **HIGH**: *"Thiết kế poster — im lặng 3 ngày, còn 2
ngày tới hạn, đang chặn 3 task ở 3 team."*

**Cách quay quan trọng hơn nội dung.** Trình tự bắt buộc:
1. Mở **evidence panel trước** — cho xem đúng 4 update rời rạc kia.
2. Hỏi thẳng khán giả: *"Có ai đọc 4 dòng này mà thấy được không?"*
3. Rồi mới mở alert.

**Câu thoại**: *"Không một update nào nói 'tôi đang bị chặn'. Không ai khai báo.
Bằng chứng nằm rải ở 4 người, 4 ngày, 4 team — nên không ai ghép được. Hệ thống
ghép được, vì nó đọc tất."*

> ⚠ **Không được chiếu alert trước rồi mới giải thích.** Chiếu alert trước thì
> khán giả nghĩ "ừ thì dashboard nào chả có alert". Phải cho họ **tự thấy mình bỏ
> sót** rồi hệ thống mới lên tiếng. Trình tự này là toàn bộ sức nặng của moment.

### Moment 3 — Từ phát hiện tới hành động (~50s)

Alert có sẵn 2-3 gợi ý kèm owner + deadline. Bấm 1 cái → follow-up ra đời, alert
chuyển acknowledged, audit log ghi lại.

**Câu thoại**: *"Dashboard thường dừng ở chỗ báo cho bạn biết. Chúng tôi đi tiếp
một bước: ai làm, xong khi nào."*

### Moment 4 — Trí nhớ có bằng chứng, và biết nói không biết (~90s)

**Phần A** — hỏi: *"Tại sao team quyết định tổ chức offline?"*
→ Trả lời kèm citation → **click citation → hiện nguyên văn** meeting note 05/07.
*(Nhớ demo cả gõ không dấu: "tai sao chon offline" — vẫn ra. Đã verify trên DB.)*

**Phần B** — hỏi tiếp: *"Tại sao chọn ngày 15/8 mà không phải cuối tháng?"*
→ **TỪ CHỐI**: *"Chưa tìm thấy quyết định hoặc bằng chứng phù hợp trong dữ liệu
hiện có."*

**Câu thoại**: *"Hai câu hỏi giống hệt nhau về hình thức. Câu đầu có người ghi
lại, câu sau thì không — và hệ thống không bịa ra. Một AI biết nói 'tôi không
biết' thì đáng tin hơn một AI luôn có câu trả lời."*

---

## Q6 — Câu hỏi cố tình KHÔNG có dữ liệu

**Chốt: *"Tại sao chọn ngày 15/8 mà không phải cuối tháng?"***

Vì sao đúng câu này, không phải câu khác — đây là chỗ tinh tế nhất của cả seed:

```mermaid
flowchart TB
    Q1["❓ 'Tại sao chọn offline?'"]
    Q2["❓ 'Tại sao chọn 15/8?'"]
    E1["✅ Có meeting note 05/07<br/>+ khảo sát volunteer<br/>+ decision record"]
    E2["❌ Không ai ghi lại<br/>ngày chốt trong lúc nào"]
    A1["Trả lời + 3 citation"]
    A2["⛔ TỪ CHỐI"]
    Q1 --> E1 --> A1
    Q2 --> E2 --> A2
    N["🎯 HAI CÂU CÙNG HÌNH THỨC<br/>Khác nhau ở CHỖ CÓ BẰNG CHỨNG HAY KHÔNG<br/>→ chứng minh hệ thống KIỂM TRA nguồn,<br/>chứ không phải THIẾU tính năng"]
    A1 -.-> N
    A2 -.-> N
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A1,E1 good
    class A2,E2,N bad
```

**Sai lầm cần tránh**: chọn câu lạc quẻ kiểu *"Ngân sách workshop bao nhiêu?"*.
Giám khảo sẽ nghĩ *"à, tại tụi nó chưa làm tính năng ngân sách"* → thành **điểm
yếu** chứ không phải điểm mạnh.

Câu *"Tại sao chọn 15/8?"* thì khác: nó **cùng loại y hệt** câu hỏi vừa trả lời
ngon lành ngay trước đó. Cùng về decision, cùng về workshop, cùng cách hỏi. Khác
đúng một chỗ: **một cái có người ghi lại, một cái không.** Đến đây thì không thể
hiểu nhầm thành thiếu tính năng nữa.

> **Đòn bồi** — nói ngay sau khi hệ thống từ chối:
> *"Và câu hỏi vừa bị từ chối đó được ghi lại. Nó chính là bản đồ chỗ tổ chức
> đang quên ghi. Lần sau chốt ngày, sẽ có người nhớ ghi lý do."*
>
> Biến chính sự thất bại thành dữ liệu. Đây là chỗ đáng lấy điểm nhất của Epic C,
> và nó rẻ — chỉ là log lại câu hỏi rỗng.

### Decision "offline vs online" — evidence phải rải 3 nguồn

Để moment 4 phần A có **3 citation** chứ không phải 1 (1 citation thì trông như
tra keyword; 3 citation từ 3 nguồn khác nhau mới ra dáng trí nhớ tổ chức):

| Nguồn | Ngày | Nội dung |
| :-- | :-- | :-- |
| `meeting_note` | 05/07 | Biên bản họp: cân nhắc offline vs online, lo ngại chi phí venue |
| `update` (Khoa) | 06/07 | *"Khảo sát 40 volunteer: 32 người muốn gặp trực tiếp, bảo online mệt lắm rồi"* |
| `decision` | 07/07 | Chốt **offline**, rationale: tương tác + phản hồi volunteer + đã có venue tài trợ |

---

## Cấu trúc seed đầy đủ

Theo D4 trong plan: 25 update · 9 meeting note · 18 task · 6 decision · 7 blocker.

| Loại | SL | Phân bổ |
| :-- | --: | :-- |
| `sources` kind=update | 25 | 4 team × ~6 update, trải 05/07 → 18/07 |
| `sources` kind=meeting_note | 9 | Họp tuần + 2 họp chuyên đề (offline/online, sponsor) |
| `tasks` | 18 | 4 = mắt xích blocker ẩn · 14 = nền (có cả `done` cho thật) |
| `decisions` | 6 | Offline/online ⭐ · venue hội trường B · ngày 15/8 (**KHÔNG có rationale** ⭐) · sponsor · giá vé · số lượng in |
| `blockers` | 7 | 1 khai báo rõ · **1 ẩn ⭐** · 5 nền (có cái đã resolved) |
| `dependencies` | ~6 | 3 = chokepoint poster ⭐ · 3 nền |
| `people` | 8 | 4 volunteer / 4 staff |
| `teams` | 4 | Design · Marketing · Operations · Partnership |

### Ba luật viết seed — vi phạm là hỏng demo

**1. Nhiễu là bắt buộc, không phải cho vui.**
Trong 25 update phải có update **chả liên quan gì**: *"mai em xin nghỉ đi khám
răng"*, *"ai để quên áo khoác ở văn phòng ko"*. Vì sao: extraction lọc được nhiễu
mới chứng minh nó **hiểu**, chứ không phải bạ gì cũng trích. Seed sạch bong 100%
task/blocker là seed giả.

**2. Không ai được nói "tôi đang bị chặn".**
Nói ra là mất blocker ẩn. Chỉ được nhắc **thoáng qua, cuối câu, lẫn giữa việc
khác** — đúng cách người thật viết.

**3. Giọng phải khác nhau theo người.** Đây là phần **chỉ Phượng làm được**:

| Người | Giọng |
| :-- | :-- |
| Ngọc (volunteer, Design) | Ngắn, lạc quan, hay hứa: *"đang làm nha mn, tuần này xong"* |
| Minh (lead, Marketing) | Gạch đầu dòng, có số liệu, viết vội giữa 2 cuộc họp |
| Linh (volunteer, Ops) | Chi tiết, hay lo, viết dài, nhiều "à" và "với lại" |
| Bảo (volunteer, Partnership) | Formal quá mức, kiểu email công ty |
| Tuấn (lead, Ops) | Cộc lốc: *"venue ok. in ấn chờ file."* |
| Trang (lead, Partnership) | Cẩn thận, hay hỏi lại |
| Hà (lead, Design) | Bao quát, nhưng **không biết Ngọc đang kẹt** ⭐ |
| Khoa (volunteer, Marketing) | Teencode, viết tắt, emoji |

> **Vì sao tôi không tự viết 25 update này**: tôi generate ra 25 đoạn trong 2
> phút, nhưng chúng sẽ đều tăm tắp — không ai viết tắt, không ai cáu, không ai
> quên, không ai lạc đề. Giám khảo NPO nhìn ra ngay, và R3 trong plan ("seed giả
> trân") thành hiện thực. Thứ bạn có mà tôi không có: **giọng người thật lúc 11h
> đêm.**
>
> **Chia việc đề xuất**: tôi dựng khung + timeline + gài đủ bẫy (~30 phút) →
> **bạn biên tập giọng** → nạp vào qua chính Inbox (ăn 2 chim: test luôn A1 bằng
> data thật, đúng như plan Block 2 đã ghi).

---

## Checklist BA duyệt trước khi seed

- [ ] **Q3** Tên 4 team đúng với AIV thật chưa? Ai volunteer, ai staff?
- [ ] **Q3** Sự kiện trục có đúng là workshop tháng 8 không? Ngày nào?
- [ ] Người giữ nút thắt là **volunteer** — đồng ý không? *(gợi ý: nên, vì ghép được 2 painpoint)*
- [ ] **Q2** 4 demo moment như trên ổn chưa? Thứ tự quay moment 2 (**evidence trước, alert sau**) — chốt chưa?
- [ ] **Q6** Câu từ chối *"Tại sao chọn 15/8?"* — đồng ý không?
- [ ] Decision 15/8 **cố ý không ghi rationale** — cả đội biết chưa? *(ai đó "sửa cho đủ" là hỏng moment 4)*
- [ ] 8 giọng viết trên có giống người AIV thật không?

> ⚠ **Gạch đầu dòng áp chót là cái dễ hỏng nhất.** Decision *"ngày 15/8"* phải để
> trống `rationale` **có chủ ý**. Chỉ cần một người tốt bụng thấy trống rồi điền
> vào cho đầy đủ là **moment 4 phần B chết**. Ghi thẳng vào seed script một dòng
> comment: `-- CỐ Ý ĐỂ TRỐNG, ĐỪNG ĐIỀN — xem SEED-SCENARIO.md Q6`.

---

*Liên quan: [`BRD.md`](./BRD.md) · [`PROCESS-FLOW.md`](./PROCESS-FLOW.md) · [`ARCH.md`](./ARCH.md) · `VAIC-2026-ke-hoach-40h.md` (D4)*
