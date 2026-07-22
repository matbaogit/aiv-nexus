<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Context tổng hợp — VAIC 2026 \& AIV Nexus

## Cuộc thi

**Vietnam AI Innovation Challenge 2026 (VAIC 2026)** là hackathon AI-native, nơi các đội có **48 giờ** để giải một bài toán thực tế do doanh nghiệp/tổ chức đưa ra, xây prototype, deploy demo và trình bày khả năng pilot sau cuộc thi.[^1]

### Thời gian và checkpoint

| Mốc | Hạn cần nhớ | Việc phải hoàn thành |
| :-- | --: | :-- |
| **17/07/2026** | Bắt đầu hackathon | Chọn/giữ track, khóa scope và dựng vertical slice |
| **18/07, 11:00** | Checkpoint 1 | Nộp tên dự án, track/problem, mô tả giải pháp và hướng tiếp cận |
| **18/07, trước 23:00** | Checkpoint 2 | Có live URL và GitHub repository public |
| **19/07, 11:00** | Hạn chót nộp bài | Nộp toàn bộ artifacts |
| **19/07, 15:30** | Công bố Top 10 | Chuẩn bị pitch/demo nếu vào vòng tiếp |
| **19/07, 17:00** | Trao giải | — |

Credit FPT Serverless Inference của đội có hạn đến hết **19/07/2026**, nên cần dùng API thật trong demo nhưng tiết kiệm credit cho giai đoạn test và live demo.

## Bài nộp bắt buộc

- Slide pitch.
- Video demo tối đa 5 phút.
- GitHub repository **public**.
- Live deployed URL.
- Project description.
- AI collaboration log.
- Prototype AI-native có thể demo, không chỉ là ý tưởng.[^1]


## Cách chấm điểm

> ⚠️ **BẢNG DƯỚI ĐÂY LỖI THỜI (18/07)** — đây là bản ĐOÁN trước khi BTC công bố ảnh rubric thật.
> **Bộ thật 6 tiêu chí/100đ: [RUBRIC.md](RUBRIC.md)** (Kỹ thuật 20 · AI-Native 20 · Kinh doanh&Pilot 20
> · UX 15 · An toàn/Grounding 15 · Trình bày 10 — KHÔNG có "Startup potential", và 40đ UX+An toàn+Trình bày
> không hề có trong bảng dưới). Giữ bảng cũ chỉ để đối chiếu lịch sử — **cấm dùng để ưu tiên việc**.

Theo rubric chung của cuộc thi *(bản đoán cũ)*:


| Tiêu chí | Tỷ trọng | AIV Nexus cần chứng minh |
| :-- | --: | :-- |
| Problem relevance | 20% | Painpoint đúng với AIV: update thủ công, blocker muộn, thất lạc institutional memory |
| AI-native architecture | 20% | AI extraction + evidence-grounded search là lõi sản phẩm, không phải chatbot gắn thêm |
| Technical execution | 15% | Extraction JSON, Postgres, rule engine, guardrail, API ổn định |
| Deployment | 15% | Live URL chạy được trên Ubuntu/on-premise, có Docker và README |
| Feasibility | 15% | MVP nhỏ, human review, pilot 3 tháng với một AIV program |
| Startup potential | 15% | Có thể mở rộng cho nonprofit, cộng đồng, tổ chức education/research dùng volunteer |

**Lưu ý:** Track AIV không nêu thêm ba tiêu chí chuyên biệt như track Điện Máy Xanh; vì vậy khả năng thắng nằm ở việc chứng minh bài toán thật, giải pháp AI-native, triển khai được và pilot rõ ràng.[^1]

***

# Đội thi

## Thành viên và vai trò

| Thành viên | Đơn vị | Vai trò trong AIV Nexus |
| :-- | :-- | :-- |
| **Lường Thế Nam** | Team AI | Team Lead, Product Owner, scope, mentor sync, pitch, pilot plan |
| **Đinh Thị Ngọc Phượng** | Team AI | Business Analyst, volunteer workflow, data model, taxonomy blocker/decision, UAT |
| **Nguyễn Duy Đông** | Team AI | AI Developer, FPT inference, structured extraction, RAG/evidence Q\&A, guardrail |
| **Trần Anh Tú** | Team VUX | UX/UI, Operations Pulse, AI Inbox, Memory Search, deck/video |
| **Đặng Huỳnh Ngọc Lâm** | Team DEV MBI | Database, retrieval, task/dependency model, rule engine |
| **Phan Thanh Đức** | Team DEV MBI | Full-stack integration, Docker, Ubuntu deploy, audit log, stability |

## Lợi thế đội

- Có đủ **Product/BA/AI/UX/Backend/DevOps**, phù hợp với bài enterprise workflow.
- Có Ubuntu server sẵn để deploy browser-accessible/on-premise.
- Có kinh nghiệm hợp lý với workflow, audit, dữ liệu có cấu trúc và hệ thống vận hành.
- Có FPT Serverless Inference làm lớp AI, nhưng app/database/rule engine vẫn chạy trên hạ tầng của đội.

***

# Track đã chọn

## Track

**Đổi mới Sáng tạo**
**Track Owner:** AI for Vietnam
**Đề bài:** *Cross Team Operation Management and Communications*

## Bối cảnh AIV

AI for Vietnam là tổ chức phi lợi nhuận thúc đẩy giáo dục, nghiên cứu và ứng dụng AI cho Việt Nam. Tổ chức triển khai nhiều hoạt động liên quan đến cộng đồng, đào tạo, workshop, R\&D và dữ liệu mở; mô hình này cần phối hợp giữa nhiều workstream và volunteer luân phiên.[^2][^3]

### Painpoint BTC đưa ra

1. Weekly status update đang được thu thập và tổng hợp thủ công.
2. Không có format chuẩn, aggregation tự động hay visibility theo thời gian thực.
3. Blocker thường chỉ lộ ra khi đã gây chậm tiến độ.
4. Decision và rationale rải rác trong chat, email, meeting note hoặc trí nhớ cá nhân.
5. Một vài người giữ toàn bộ bối cảnh, trở thành single point of failure.
6. Volunteer mới hoặc người quay lại không tự tra được lịch sử, lý do quyết định và đầu mối cần liên hệ.
7. Tổ chức bị buộc phải “tái tạo shared context” mỗi tuần thay vì tập trung thực thi.

***

# Dự án

## Tên

# AIV Nexus

### AI Operations Memory \& Blocker Copilot

**Tagline:** *Biến cập nhật rời rạc thành trí nhớ tổ chức và hành động đúng lúc.*

## One-liner

> AIV Nexus biến update, meeting note và volunteer briefing thành dữ liệu vận hành có cấu trúc, có nguồn; phát hiện blocker xuyên team sớm; và giúp mọi người tự tra cứu bối cảnh hoặc quyết định mà không phụ thuộc vào một người “nhớ mọi thứ”.

## Người dùng chính

| Persona | Nhu cầu |
| :-- | :-- |
| Volunteer | Biết việc cần làm, báo blocker nhanh, tra quy trình/context |
| Volunteer mới | Onboard nhanh, không phải hỏi lại lịch sử dự án |
| Team Lead | Không phải tổng hợp update thủ công; thấy rủi ro sớm |
| Program/Operations Lead | Nhìn dependency xuyên team, tạo action và theo dõi tiến độ |
| AIV leadership | Giảm single point of failure, lưu institutional memory bền vững |


***

# Scope MVP 48 giờ

## Ba luồng buộc phải hoàn thành

### 1. AI Update Inbox

Người dùng dán một status update hoặc meeting note bằng ngôn ngữ tự nhiên. AI trích xuất:

- Status/completed work.
- Task.
- Owner/team.
- Deadline.
- Blocker.
- Dependency.
- Decision/rationale nếu có.
- `source_quote` cho từng fact.

~~Người dùng review rồi mới bấm **Confirm** để dữ liệu trở thành organizational memory.~~ **(CR-015 — bỏ human confirm:** extraction hợp lệ auto-commit thẳng vào memory; người **hậu kiểm** sửa/xóa sau, audit log đầy đủ.)

### 2. Operations Pulse \& Blocker Radar

Dashboard hiển thị:

- Blocker theo cấp `High`, `At Risk`, `Watch`.
- Task gần hạn hoặc overdue.
- Task không có cập nhật quá 3 ngày.
- Dependency chặn nhiều đầu việc.
- Team/volunteer chưa cập nhật.
- Next action có owner và deadline.

**Rule engine** tính risk; AI chỉ giải thích tác động và gợi ý hành động.

### 3. Decision \& Volunteer Memory Search

Người dùng hỏi:

- “What is blocking the workshop?”
- “Why did we choose the offline format?”
- “Who owns the poster issue?”
- “What is the check-in process for volunteers?”

AI chỉ trả lời từ evidence đã lưu; UI luôn hiển thị source card/quote. Không có nguồn, hệ thống trả:

> “Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có.”

***

# Demo context

Không sử dụng dữ liệu nội bộ thật của AIV. Dùng **AIV-like synthetic demo data**, gắn với một workshop cộng đồng giả lập.

## Program demo

**AIV GenAI Community Workshop**


| Workstream | Trách nhiệm |
| :-- | :-- |
| Program/Training | Agenda, content, speaker |
| Community | Participant registration, volunteer recruitment |
| Marketing \& Design | Poster, social media assets |
| Partnership | Venue, sponsor, partner coordination |
| Operations | Check-in, shift assignment, logistics |
| Volunteers | Check-in, attendee support, media, technical support |

## Câu chuyện xuyên suốt

```text
Poster/registration form chưa được duyệt
→ Volunteer roster chưa thể chốt
→ Operations chưa phân ca và training
→ Check-in readiness của workshop bị rủi ro
```

Một dashboard tốt phải chỉ ra không chỉ “poster bị trễ”, mà còn **nó đang chặn những team nào, deadline nào bị ảnh hưởng và ai cần hành động tiếp theo**.

***

# Kiến trúc chốt

```mermaid
flowchart LR
    A[Volunteer update / Meeting note / Briefing] --> B[AI Extraction]
    B --> C[Validate + Auto-commit — CR-015, hậu kiểm sau]
    C --> D[(AIV Operations Memory)]
    C --> V[Vector link blocker↔task + auto-create Person/Team — CR-015]
    V --> D

    D --> E[Rule Engine]
    E --> F[Operations Pulse & Blocker Radar]

    D --> G[Evidence Retrieval]
    G --> H[AI Memory Search]
    H --> I[Answer + Source Cards]
```

| Thành phần | Nhiệm vụ |
| :-- | :-- |
| Next.js + TypeScript | Web UI |
| Node.js API | Orchestration, validation, API |
| PostgreSQL | Source, task, blocker, decision, action, audit logs |
| FPT Serverless Inference | Structured extraction và evidence-grounded answer |
| Rule engine | Deadline/stale/dependency risk |
| Docker Compose + Ubuntu | On-premise/browser-accessible deployment |


***

# Guardrail bắt buộc

- AI chỉ extract fact hiện diện trong source.
- Mọi task/blocker/decision phải có `source_quote`.
- Không rõ owner, deadline hoặc rationale thì ghi `null`, không suy diễn.
- ~~Human review trước khi ghi object quan trọng vào memory.~~ **(CR-015 — thay bằng:** evidence-gated auto-commit — chỉ record qua schema validate + `source_quote` thật mới vào memory; người hậu kiểm sửa/xóa, audit log ghi mọi thao tác.)
- AI không tự gửi message, tự đổi deadline, tự giao việc hoặc tự đánh giá volunteer.
- Q\&A không có evidence phải từ chối suy đoán.
- Không dùng dữ liệu cá nhân, tài liệu partner hoặc dữ liệu dự án chưa công khai của AIV.
- Không claim AIV đang dùng Slack/Notion/Google Drive nếu chưa được Track Owner xác nhận.

***

# Out of scope

- Tích hợp Slack/Gmail/Google Drive/Notion thật.
- OAuth/SSO/RBAC production hoàn chỉnh.
- Email/Zalo/Slack notification thật.
- Calendar hoặc task sync thật.
- Performance scoring/ranking volunteer.
- Dự đoán volunteer nào sắp rời đi.
- Knowledge graph/multi-agent phức tạp. *(CR-015: vector search — pgvector — được dùng, phạm vi CHỈ link blocker↔task + dedupe Person/Team.)*
- Multi-tenant SaaS.
- Dashboard analytics lớn.

***

# Definition of Done

Trước checkpoint 2, đội phải có:

- [ ] Live URL mở được bằng mạng ngoài.
- [ ] GitHub public không chứa API key.
- [ ] Seed data tự nạp được.
- [ ] Dán update → AI extraction → auto-commit lưu Postgres *(CR-015 — bỏ bước review/confirm; có hậu kiểm sửa/xóa)*.
- [ ] Pulse có ít nhất ba risk cards từ rule engine.
- [ ] Một blocker có dependency liên team và suggested action.
- [ ] Tạo được follow-up action có owner/deadline.
- [ ] Memory Search trả lời ít nhất năm câu hỏi mẫu.
- [ ] Mỗi câu trả lời có evidence/source.
- [ ] Một câu không có dữ liệu trả “Chưa tìm thấy bằng chứng phù hợp”.
- [ ] Audit log ghi nhận extraction auto-commit, thao tác hậu kiểm (sửa/xóa) và action creation *(CR-015)*.
- [ ] FPT inference được gọi thật trong demo.
- [ ] README: architecture, setup, environment variables, demo flow, pilot plan.

***

# Pitch 30 giây

> AI for Vietnam vận hành nhiều chương trình với các team và volunteer luân phiên, nhưng tiến độ, blocker và quyết định thường bị phân tán trong các cuộc trao đổi hằng ngày.
>
> **AIV Nexus** biến các update và meeting note đó thành institutional memory có cấu trúc, có bằng chứng. Hệ thống phát hiện dependency rủi ro trước khi công việc bị chậm, đồng thời giúp volunteer mới tự tìm đúng bối cảnh, quy trình và đầu mối thay vì phụ thuộc vào một người giữ mọi thông tin.
>
> AIV Nexus không thay thế cộng tác; nó giữ lại tri thức của cộng đồng và biến tri thức đó thành hành động đúng lúc.

<div align="center">⁂</div>

[^1]: VI-VAIC-2026-HACKERS-GUIDELINES.pdf

[^2]: https://aiforvietnam.org/

[^3]: https://vov.vn/xa-hoi/meta-nic-va-aiv-hop-tac-dua-tieng-viet-len-ban-do-tri-tue-nhan-tao-toan-cau-post1161285.vov

