# PITCH-DECK — Kịch bản slide Demo Day (pitch 4' + Q&A 2')

> Kịch bản để dựng deck (HTML/Canva/GSlides) — đủ chi tiết để dựng không cần hỏi lại.
> Nguồn nội dung: `docs/BA/JUDGE-PACK/*` + `BASELINE.md` + README (bộ số ĐÃ đồng bộ 19/07:
> **208 test · 5.6s/nguồn · 78s≈1.3' vs ~21' · ~16× · 53 thao tác · $25–40/th @100 TNV**
> — CẤM dùng số cũ 142/124/22'/23'/77 thao tác).
> Người pitch: Nam · duyệt wording: Phượng · 11 slide chính (~235s) + 2 backup.

## Design tokens (từ `frontend/src/app/globals.css` — deck đồng bộ màu với app khi chuyển màn demo)

| Vai trò | Token | Mã màu |
|---|---|---|
| Nền slide thường / chữ chính / chữ phụ | white / gray-900 / gray-500 | `#ffffff` / `#101828` / `#667085` |
| Accent chính (tiêu đề, số to, CTA) | brand-500 | `#723CEB` |
| Accent đậm / nền khối nhạt | brand-800 / brand-100 | `#481FA5` / `#EEE6FF` |
| Nền cover + closing (chữ trắng, accent `#8E62EF`) | brand-950 / brand-900 | `#241052` / `#3a1a82` |
| Risk — ĐÚNG như Pulse: High / At-risk / Watch | error / orange-500 / gray | đỏ / `#fb6514` / xám |
| Đã xác nhận / OK | success | xanh lá hệ success |
| Font | Inter (`--font-inter`) | số to weight 700–800 |

Quy tắc: mỗi slide ≤1 màu accent + neutral; không gradient ngoài palette; logo/QR góc phải dưới.

## Map rubric → slide (tự kiểm trước khi dựng)

| Tiêu chí | Điểm | Chứng minh tại |
|---|---|---|
| ① Kỹ thuật | 20 | S9 (208 test, latency) + demo sống chạy trên live |
| ② AI-Native | 20 | S7 (LLM ↔ tất định) |
| ③ Business/Pilot | 20 | S9 (ROI) + S10 (pilot, KPI, cost) |
| ④ UX AI-Native | 15 | S4–S6 (dán-là-xong, từ chối tử tế) |
| ⑤ An toàn/Grounding | 15 | S6 (refusal sống) + S8 (7 lớp) |
| ⑥ Trình bày | 10 | cả deck + B1/B2 |

---

## S1 — COVER · 10s

- **Thông điệp:** AIV Nexus — AI Operations Memory & Blocker Copilot.
- **Nội dung:** tên sản phẩm · đội Eye of the Storm · track Đổi mới sáng tạo · `aiv-nexus.vaic.matbao.ai`.
- **Visual:** nền `#241052`, wordmark trắng, accent `#8E62EF`; QR live URL góc phải.
- **Nói:** "Chào ban giám khảo. AIV Nexus — bộ nhớ vận hành có bằng chứng cho đội tình nguyện."

## S2 — PAINPOINT (1 nhân vật) · 20s

- **Thông điệp:** Mỗi tuần, điều phối viên mất ~21 phút chỉ để DỰNG LẠI bức tranh từ tin nhắn rải rác.
- **Nội dung:** Chị Lan — điều phối 3 team + volunteer luân phiên. Sáng thứ Hai: lục chat từng nhóm, chép tay từng việc, đoán việc nào đang kẹt. 3 nỗi đau: **update thủ công · blocker lộ muộn · quyết định thất lạc**.
- **Visual:** trái — ảnh minh hoạ chat lộn xộn (mờ); phải — 3 icon nỗi đau; số "~21 phút/tuần" to `#723CEB`.
- **Nói:** "Ba nỗi đau này chính là đề bài của AIV. Và chúng gặp nhau ở một chỗ: thông tin nằm trong tin nhắn, không nằm trong hệ thống."

## S3 — GIẢI PHÁP: 3 KHOẢNH KHẮC · 15s

- **Thông điệp:** Dán tin nhắn vào — máy lo phần còn lại.
- **Nội dung:** luồng rút gọn 3 bước sẽ demo: **① Dán → tự trích + trích dẫn nguồn** · **② Radar rủi ro tự gắn cờ** · **③ Hỏi → trả lời có nguồn / KHÔNG có thì từ chối**. (Chi tiết kỹ thuật: slide 7.)
- **Visual:** 3 khối ngang nền `#EEE6FF`, mũi tên; mỗi khối đánh số khớp 3 màn demo.
- **Nói:** "Ba khoảnh khắc, tôi demo sống ngay bây giờ trên bản đang chạy internet."

## S4 — DEMO SỐNG ① Dán-là-xong · 35s

- **Cue:** RỜI DECK → app tab "Nạp thông tin" (đã login sẵn, seed sạch). Slide này chỉ là NỀN khi quay lại: screenshot Inbox + caption.
- **Kịch bản thao tác:** dán **mẫu update tuần** (mẫu đã verify 19/07 — tái dùng 100% seed, badge "Đã có trong kho") → chỉ vào record: đầu việc/blocker/quyết định + **nguyên văn trích dẫn** dưới mỗi cái → badge Đã lưu.
- **Nói:** "Không form, không field. Dán đúng cái tin nhắn vẫn nhận hằng ngày. Mỗi dòng máy trích đều kèm nguyên văn câu gốc — không có câu gốc là không được lưu."
- **⚠ Mẫu poster/standee chỉ paste 1 lần/lượt demo** (ghi chú TEST-DEMO 19/07).

## S5 — DEMO SỐNG ② Radar rủi ro · 35s

- **Cue:** app → "Quản lý công việc" (Pulse).
- **Kịch bản thao tác:** chỉ thẻ **High** (đỏ): *"Việc này trễ hạn và đang chặn 3 việc của 2 team khác"* — mức rủi ro do **luật tất định** tính (mã R01/R06 chỉ là chú thích nhỏ trên thẻ), phần *giải thích* mới là AI. Chỉ vào: trích dẫn bằng chứng + **việc cần làm + người phụ trách**.
- **Visual nền:** screenshot thẻ High; 2 nhãn màu: "LUẬT quyết định mức" (`#723CEB`) / "AI chỉ giải thích" (xám).
- **Nói:** "Cùng dữ liệu — cùng kết quả, kiểm lại được. Chúng tôi không để model phán cái quan trọng."

## S6 — DEMO SỐNG ③ Có nguồn / TỪ CHỐI · 35s (cảnh đắt nhất)

- **Cue:** app → "Tra cứu".
- **Script CỐ ĐỊNH (chỉ dùng câu gợi ý đã verify 19/07 — KHÔNG ứng khẩu):**
  - Bấm *"Ai phụ trách trang Thể lệ & FAQ?"* → expected: **"Tùng phụ trách trang Thể lệ & FAQ [1]"** + source card mở được.
  - Gõ *"Ngân sách workshop là bao nhiêu?"* (cố ý không có trong dữ liệu) → expected NGUYÊN VĂN: **"Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."**
- **Câu chuyển nếu 1 câu lỗi/timeout:** "Mạng sự kiện đang chậm — đây là kết quả y hệt tôi chạy sáng nay" → B2.
- **Nói (chốt):** "Đội nào cũng khoe AI trả lời hay. Chúng tôi khoe AI biết **nói KHÔNG** khi không có bằng chứng. QUAY LẠI DECK."

## S7 — KIẾN TRÚC AI-NATIVE · 20s

- **Thông điệp:** LLM trích xuất — evidence gate + rule engine kiểm soát.
- **Nội dung:** diagram giản lược từ README §2: nguồn → **AI extract** (LLM) → **evidence gate** (tất định: trích dẫn phải có thật) → memory (Postgres+pgvector, vector CHỈ nối liên kết — không tạo fact) → **rule engine tất định** → Pulse / Search fail-closed. Adapter đổi provider bằng 1 biến env.
- **Visual:** khối LLM tô `#EEE6FF` + nhãn "AI", khối tất định tô trắng viền `#723CEB` + nhãn "LUẬT".
- **Nói:** "AI đứng đúng chỗ nó giỏi: đọc ngôn ngữ tự do thành dữ liệu có cấu trúc. Mọi quyết định quan trọng là luật — kiểm được, lặp lại được."

## S8 — AN TOÀN 7 LỚP · 25s

- **Nội dung (7 dòng, mỗi dòng 1 icon):** trích dẫn bắt buộc & phải nguyên văn · không đủ bằng chứng → từ chối · nguồn bất biến · sửa/xóa có audit append-only · AI không tự nhắn/không giao việc · chống prompt-injection (escape) · fail-soft không sập.
- **Visual:** bảng 7 lớp, tick success xanh; footer: "mọi lớp đều demo/test được — 208 test".
- **Nói:** "Nếu AI sai? Ba tầng chặn: chỉ trích được cái có thật — không đủ thì từ chối — người hậu kiểm, mọi thay đổi có vết."

## S9 — SỐ ĐO ĐƯỢC + ROI · 30s

- **Thông điệp:** ~21 phút tay → ~1.3 phút — giảm **~16×**.
- **Nội dung:** 2 cột: LÀM TAY ~21' · 53 thao tác (ước lượng op-count) ↔ NEXUS **78s** đo thật (41 call live) · **0 bước chép lại trong flow được đo**. Hàng dưới: 208 test hệ thống trên Postgres thật · extract median 5.6s · Pulse 88ms (đo trên live).
- **Chân slide (BẮT BUỘC — LD-D-008, chữ nhỏ):** *"Phía người: ước lượng op-count trên kịch bản synthetic + giả định thời gian công khai, mức sàn — không phải bấm giờ. Phía máy: đo thật trên live."*
- **Visual:** bar chart 2 cột (tay xám cao / Nexus tím `#723CEB` thấp), số 16× to nhất slide.

## S10 — PILOT VỚI CHÍNH AIV · 15s

- **Thông điệp:** Không đi tìm khách hàng giả định — đơn vị ra đề là người dùng đầu tiên.
- **Nội dung:** timeline 3 tháng: T1 một chương trình thật → T2 ba team → T3 đo lại & go/no-go (**owner quyết: điều phối viên AIV + đội**). KPI: thời gian dựng bức tranh (baseline ~21' → target <5') · số blocker phát hiện TRƯỚC họp (baseline 0 → target ≥3/tháng) · % câu tra cứu có nguồn (target >90%). Chi phí **~$25–40/tháng**.
- **Footnote:** *giả định 100 TNV, ~2.200 lượt trích + ~2.500 tra cứu/tháng, Gemini 3 Flash + Embedding 2, đơn giá 07/2026.* Data thật chỉ vào pilot khi có consent.

## S11 — CLOSING + ASK · 10s

- **1 câu nhớ được (to, giữa slide):** "AI biết **nói KHÔNG** — đó là thứ một tổ chức dám tin."
- **Ask:** "Chúng tôi xin 1 chương trình AIV tháng 8 để chạy pilot đầu tiên."
- **Visual:** nền `#241052`; 3 câu chốt BA (Không chatbot · Không bịa · Người kiểm soát) chữ nhỏ dưới; QR live + credential demo.
- **Speaker note (nói nếu còn giây, không chiếu):** dữ liệu demo 100% synthetic; roadmap mở rộng = connector **Zalo OA / Slack / email / Google Form** đổ vào CÙNG cổng bằng chứng → điểm nghẽn phát hiện tự động liên tục (chi tiết B3 + `MO-TA-DU-AN.md` mục 7).

---

## B1 — BACKUP Q&A (chiếu khi được hỏi) · 6 câu

| Câu | Trả lời 15s |
|---|---|
| AI sai thì sao? | 3 tầng: trích nguyên văn / không đủ → từ chối / người hậu kiểm + audit. Demo được ngay. |
| Khác gì Notion/Slack + GPT? | Trí nhớ CÓ KIỂU + bắt buộc dẫn nguồn; rủi ro do luật tất định — không phải chatbot tóm tắt. |
| Dữ liệu thật? | Demo synthetic (ghi rõ); nguồn bất biến; pilot mới dùng data thật, có consent. |
| Số ROI tin được không? | Phía người là ước lượng op-count công khai giả định — mức sàn; phía máy đo thật 41 call. Không trộn hai loại số. |
| Scale được không? | Suất LÀM TAY/đơn vị gần như không đổi theo cỡ (~90–101 s/nguồn, ước lượng qua 4 kịch bản — BASELINE) → lợi ích 16× giữ được khi quy mô tăng; chi phí tỉ lệ thuận lượng dùng; stack 1 VPS + managed LLM. Roadmap: connector Zalo/Slack/email nạp nguồn TỰ ĐỘNG vào cùng evidence gate (→ B3). |
| Áp dụng tổ chức khác? | Mọi tổ chức điều phối qua chat rời rạc: NPO, CLB sinh viên, BTC sự kiện, đội thiện nguyện, agency nhỏ — không đổi kiến trúc, chỉ thêm nguồn nạp (→ B3). |
| Privacy/consent? | Nguồn bất biến + audit; AI không tự gửi gì ra ngoài; data thật cần consent từng nguồn trước khi nạp. |

## B2 — BACKUP FALLBACK theo điểm hỏng

| Điểm hỏng | Làm gì | Câu chuyển soạn sẵn |
|---|---|---|
| App không mở | chiếu bộ screenshot 3 màn (chụp sau `make reset` + UAT xanh) | "Mạng sự kiện có vấn đề — đây là hệ thống lúc 9h sáng nay, live URL các anh chị mở được trên điện thoại ngay." |
| Extract chậm/timeout | chuyển video cut cảnh dán→record (từ video nộp) | "LLM đang bận — video này quay trên đúng bản live." |
| Search/refusal lệch | dùng screenshot cặp trả lời + từ chối đã verify | "Kết quả y hệt tôi chạy sáng nay — mời anh chị tự thử sau phiên." |
| Mất mạng hoàn toàn | pitch deck-only: S4–S6 dùng screenshot nền, giữ nguyên lời nói | (không đổi lời — screenshot đã là nền mỗi slide demo) |

## B3 — BACKUP MỞ RỘNG (chiếu khi hỏi scale/vision) — toàn bộ là ROADMAP

- **Thông điệp:** Mỗi kênh mới chỉ là một NGUỒN NẠP — kiến trúc bằng chứng không đổi.
- **Visual:** trái — 4 logo kênh **Zalo OA · Slack · Email · Google Form** (nhãn "roadmap" trên mỗi logo) → mũi tên đổ vào 1 khối "Cổng bằng chứng + trích dẫn nguyên văn" (`#723CEB`) → phải: Pulse/Tra cứu như hiện tại. Dưới: hàng chữ "tổ chức tương tự: NPO · CLB sinh viên · BTC sự kiện · đội thiện nguyện · agency nhỏ".
- **Nói:** "Hôm nay người dán tin nhắn vào; roadmap là các kênh tự đổ vào — điểm nghẽn được phát hiện liên tục thay vì chờ người dán. Nhưng ranh giới không đổi: fact vẫn phải có trích dẫn, AI vẫn không tự hành động, thiếu bằng chứng vẫn từ chối."
- **Nguồn nội dung:** `MO-TA-DU-AN.md` mục 7 (đã ghi rõ từng connector + ranh giới an toàn).

---

## Ghi chú dựng

1. **Render:** HTML slide 16:9 (in-repo `docs/VAIC/pitch/`) → PDF, hoặc Phượng/Nam dựng Canva/GSlides theo đúng kịch bản này. Làm SAU khi nộp 11:00.
2. **Screenshot demo:** chụp SAU `make reset` + UAT xanh (thẻ/màn đúng seed chuẩn); 3 màn: Inbox có record + quote · thẻ Pulse High · cặp Tra cứu trả lời/từ chối.
3. Tổng nói ~235s / khung 240s — tập nói 2 lần có bấm giờ trước Demo Day.
4. Video nộp ≤5' ≠ pitch 4' — đừng lẫn hai nhịp.
5. Wording mọi chữ hiển thị: Phượng duyệt (quyền BA).
