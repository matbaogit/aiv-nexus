# MOCKUP-ANALYSIS — catalog chi tiết `docs/mockup/` đối chiếu hệ thống thật (agent rà 18/07 tối)

> Bản đầy đủ do agent đọc HẾT mockup (server.ts + 5 component + db.json) đối chiếu code thật.
> Tóm tắt hành động: xem `DISCOVERY-1807-TOI.md` §5. Nhãn: [TRÙNG] đã có · [TÁI-DÙNG] thiếu và đáng lấy · [BỎ] thiếu nhưng không đáng làm đêm nay.

## server.ts (Express + Gemini thật)

- **Prompt trích xuất** (dòng 307-343): cùng triết lý sourceQuote-nguyên-văn với prompt thật — [TRÙNG]. Riêng mục 4 **DEPENDENCIES tách thành object riêng có sourceQuote** — thật dùng `affected_work` chuỗi ";" — [BỎ đêm nay] (đổi contract ~1-2h, ghi CR nếu làm sau).
- **Auto-commit bypass confirm** (425-650): [TRÙNG] CR-015; thật CHẶT HƠN — mockup lưu record quote-sai kèm badge cảnh báo, thật loại hẳn qua evidence gate → **không học theo mockup điểm này**.
- **resolvePerson/Team + normalize tên** (461-506): [TRÙNG] — thật dùng vector embedding, mạnh hơn substring của mockup.
- **findRelatedTask keyword-overlap** (238-267): [TRÙNG] — thật dùng cosine thật.
- **Rule engine mockup vs R01-R07 thật:**
  - Rule overdue có "quá hạn N ngày" cụ thể — [TÁI-DÙNG nhỏ] (alert thật chỉ nói chung).
  - Rule high-impact-dependency **liệt kê TÊN task bị chặn trong câu impact** — [TÁI-DÙNG nhỏ] (thật chỉ đếm số).
  - **Rule `repeated_blocker`** (156-177): quét blocker active chứa 1/8 từ khóa (nhân sự/design/onboard/tài liệu/chất lượng/phản hồi/chờ duyệt/ngân sách) xuất hiện ở ≥2 team → risk cấp tổ chức. **KHÔNG có tương đương trong R01-R07** — rule duy nhất nhìn pattern cross-team. [TÁI-DÙNG mạnh — Top10 #2].
- **`/api/query` Q&A** (883-991): prompt refusal + trích nguồn — [TRÙNG] và thật TỐT HƠN (citation-gate là code, mockup chỉ hứa trong prompt; mockup nhét toàn bộ DB vào 1 prompt, không retrieval). Tham khảo được: format `"(Nguồn: 'Tên tài liệu')"` ngay trong text answer.
- **`/api/assess-risks` — báo cáo "CRO" tự do** (994-1044): prompt 4 phần (Operational Health Index / nút thắt / hành động / bền vững khi volunteer đổi liên tục). **Không có ở thật** — [TÁI-DÙNG — Top10 #3].
- Progress slider + resolve blocker (1047-86): progress % [BỎ] (schema không có); nút "Đã Gỡ Xong" 1-click [TÁI-DÙNG — Top10 #10].
- db.json: `mention_source_ids[]` cho Person/Team → hiển thị "N lần nhắc trong M báo cáo" — [TÁI-DÙNG khi có API kho CR-025].

## AIExtractor.tsx (944 dòng — Inbox mockup)

- **Edit-inline từng field + nút Lưu** (464-541/580-644/682-750): backend thật ĐÃ có PATCH — chỉ thiếu UI. [TÁI-DÙNG — **Top10 #1, giá trị/công tốt nhất**].
- **2 TEMPLATES mẫu Việt dài, đủ task/blocker/decision lồng nhau** (34-60): thật chỉ có 1 câu SAMPLE ngắn. [TÁI-DÙNG — Top10 #4, ~10'].
- **Bảng "Nhật ký Hậu kiểm"** (877-940): GET /audit thật có sẵn, FE chưa render ở đâu. [TÁI-DÙNG — Top10 #5].
- Badge "Đã Vector Search khớp Task ID" (611-616): link thật CÓ trong DB nhưng response /extract không lộ field — [TÁI-DÙNG nhưng đụng contract — Top10 #7, cần Đức].
- Badge "Nguồn không khớp văn bản thô": [BỎ] — thật đúng hơn (loại hẳn record).
- Loading steps xoay vòng: [TRÙNG] — thật đã có checklist tiến trình, tốt hơn.
- CTA "PHÂN TÍCH VÀ TỰ ĐỘNG COMMIT LƯU TRỮ" vs "Gửi tin" của thật: [TÁI-DÙNG 1 string — Top10 #9].
- Form title/date/select-team cứng: [BỎ] — thật paste-tự-do là chủ đích.

## OperationalDashboard.tsx (451 dòng — Pulse mockup)

- Banner tường thuật "đã quét lúc HH:MM, phát hiện N tín hiệu" (110-137): [TÁI-DÙNG] (= P1.4 đã ghi trong MVP).
- **Tách 2 box "Hệ quả/Tác động" (rose) và "Hành Động Khuyên Nghị" (emerald)** (301-323): thật gộp 1 dòng "Gợi ý:" — [TÁI-DÙNG — Top10 #8, thuần CSS/JSX].
- Badge theo LOẠI rủi ro ("Quá hạn"/"Phụ thuộc nghiêm trọng"/"Điểm nghẽn lặp lại"/"Stale") (71-104): thật chỉ badge theo mức — [TÁI-DÙNG có điều kiện] — FE tự map từ `rules[]` (R07→"Quá hạn", R02→"Phụ thuộc nghiêm trọng"…) thì KHÔNG đổi contract (= P1.5).
- Nút "Phân Tích Chiến Lược AI" + renderer markdown thủ công (126-136, 197-246): đi cùng Top10 #3.
- KPI 4 ô: [TRÙNG] RiskSummary thật.

## DataRepositories.tsx (485 dòng — Kho Dữ Liệu)

- **FE thật ĐÃ port màn này** (`repository/page.tsx` 642 dòng, 7 tab, comment: "màn do Lead thiết kế ở docs/mockup — mở rộng scope theo CR-023") — đang chạy MOCK, **chờ API kho (CR-025 mở)**. Việc còn là NỐI DÂY, không phải build UI.
- Tab Persons/Teams + badge "Tự động tạo" + "Lần nhắc: N báo cáo": [TÁI-DÙNG khi có CR-025] — đồng thời giải luôn vấn đề "Person/Team vô hình".
- Card Dependency 2 khối nối mũi tên: UI đáng giữ, data map lại từ `affected_work` (không có entity riêng).
- Search box + panel chi tiết 👁: [TRÙNG] bản port.

## InstitutionalQA.tsx (320 dòng — Memory mockup)

- 6 câu gợi ý: [TRÙNG] — `SEARCH_SUGGESTIONS` thật (4 câu) ĐÃ được BA sign-off và **verify chạy được trên seed** (tránh refusal oan) — thật kỹ hơn, không port.
- Chat nhiều lượt 2 cột: [BỎ] — thật single-turn là chủ đích (ghi trong code).
- Highlight câu refusal trong dòng chat: [TRÙNG] — thật dùng Alert, tương đương.

## OnboardingVolunteer.tsx (207 dòng)

- Màn này KHÔNG tồn tại ở thật dưới mọi hình thức.
- **Ma Trận Trách Nhiệm (Who's Who)** group-by owner + đếm completed/active (35-55, 133-173): thuần FE từ data sẵn có — [TÁI-DÙNG — Top10 #6].
- Checklist onboarding 5 bước: [BỎ] (copy-paste được nếu dư 30', local state).
- Lịch sử quyết định: [TRÙNG] tab Decisions bản port.

## App.tsx

- Persona switcher 4 vai + route theo vai: [BỎ toàn bộ] — demo đóng vai bằng lời.
- Top-bar 3 stats: [TÁI-DÙNG nhỏ, không ưu tiên].
- Sidebar "Môi trường": [TRÙNG] MockBadge.

## TOP 10 (giá trị ÷ công, kèm owner)

| # | Việc | Nguồn mockup | Công | Owner | Ghi chú |
|---|---|---|---|---|---|
| 1 | Nút **Sửa inline** Inbox (PATCH có sẵn) | AIExtractor 464-541 | Thấp | Tú | = P0.5 |
| 2 | Rule **repeated_blocker cross-team** (8 từ khóa, ≥2 team) | server.ts 156-177 | Trung | Đông (engine) + ghi CR | R01-R07 không có gì nhìn pattern tổ chức |
| 3 | **"Phân Tích Chiến Lược AI"** báo cáo CRO cho Ban điều hành | server.ts 1002-1031 + Dashboard 126-246 | Trung-thấp | Đông/Đức + ghi CR | Differentiator pitch; renderer markdown thủ công port được nguyên khối |
| 4 | 2 **TEMPLATES mẫu dài** cho Inbox | AIExtractor 34-60 | ~10' | Tú | Demo paste dài → nhiều record ấn tượng |
| 5 | **Bảng Audit UI** | AIExtractor 877-940 | Thấp-trung | Tú | GET /audit sẵn; "nhìn thấy" > "backend có" |
| 6 | **Ma Trận Trách Nhiệm** group-by owner | Onboarding 35-55,133-173 | Rất thấp | Tú | Thuần FE, đặt trong Kho Dữ Liệu |
| 7 | Badge "AI đã khớp Task" trên blocker | AIExtractor 611-616 | Trung (đổi contract) | Đức+Tú + CR | Điểm bán AI-reasoning |
| 8 | Tách box **Tác động / Hành động** trên RiskRow | Dashboard 301-323 | Rất thấp | Tú | Field có sẵn |
| 9 | Wording CTA rõ auto-commit | AIExtractor 379 | 1 string | Tú+Phượng | |
| 10 | Nút **"Đã Gỡ Xong"** blocker 1-click | Dashboard 403-443 | Thấp | Tú | PATCH status sẵn |
