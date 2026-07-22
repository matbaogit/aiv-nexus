# Phượng (BA) — checklist (re-scoped CR-011)

🌅 **SÁNG 18/07 — 4 việc, thứ tự này** (xem `BRIEFING-18-07.md`):
1. 4 artefact `docs/BA/01..04` — **CR-023: Phượng TỰ CHỐT, không cần Nam duyệt** → chốt xong nhắn nhóm + commit là FREEZE schema/định nghĩa có hiệu lực. Nhớ commit file nào còn untracked.
2. **Chốt chữ** theo `docs/WORDING-REVIEW.md` (CR-019) — Tú đang chờ để áp trước UI freeze 20:00.
3. **Chốt 6 câu acceptance + NGÔN NGỮ**: dry-run đêm qua bằng 6 câu tiếng Anh → chỉ 3 câu trả lời được; câu #4 "What is blocking registration?" bị refuse oan (retrieval không bắc cầu Anh↔Việt) — cùng câu tiếng Việt trả lời ĐÚNG. Khuyến nghị của Nam: chuyển 6 câu sang tiếng Việt; quyết cùng Nam+Lâm.
4. Duyệt nội dung seed của Lâm. ~~Mở cửa sổ baseline Đức~~ → **CR-026: baseline chạy script tự động, không còn cửa sổ mù** — Phượng chỉ còn tinh chỉnh HỆ SỐ giả định cùng Đức + lấy bảng `BASELINE.md` vào slide ROI.
- [ ] `docs/BA/01_glossary_and_blocker_definition.md` — entity + enum theo MVP.md (BA-P0.1) + định nghĩa blocker BA-P0.2 (**không cần deadline** — deadline chỉ tăng risk; bảng phân loại: external_dependency / approval / resource_access / capacity / partial / risk_or_concern / insufficient_evidence)
- [ ] `docs/BA/02_extraction_contract.json` — đúng contract BA-P0.3 (completed/tasks/blockers/decisions/missing_information; `source_quote` bắt buộc; null-không-đoán; suggested_action là đề xuất không phải fact)
- [ ] `docs/BA/03_risk_rule_matrix.md` — R01–R06 + **precedence: item trúng nhiều rule → lấy mức cao nhất, liệt kê đủ rule match** + nội dung alert từng rule
- [ ] `docs/BA/04_seed_data_and_uat.md` — seed story workshop (BA-P0.5: 12 updates · 3 meeting notes · 12–15 tasks · 4–5 blockers · 3 decisions · 8 volunteers · 4 teams; đủ 4 tình huống blocker + **bảng 6 evidence cho search**; ⚠️ R04 cần update timestamp cũ >3 ngày mới nhả card) + UAT 12 case (BA-P0.6) **map từng case → ô DoD**
- [ ] **Phượng tự chốt cả 4 (CR-023 — hết gate Nam)** → sau chốt KHÔNG đổi schema/blocker definition (trừ bug nghiêm trọng; đổi = thêm entry CR)

## A' — tối 17/07 → sáng 18/07
- [ ] **Duyệt nội dung seed** do Lâm nhập (Phượng định nghĩa + duyệt, Lâm implement): đọc từng update/note như người AIV thật, tiếng Việt tự nhiên
- [x] ~~Báo mốc mở cửa sổ baseline~~ — **hết cần theo CR-026** (baseline tự động; việc còn lại: duyệt hệ số giả định trong script của Đức)
- [ ] Giao Tú wording UI: `Draft / Đã xác nhận / Chưa tìm thấy bằng chứng` + tên 3 màn — không thuật ngữ kỹ thuật

## B–C — 18/07
- [ ] Chấm extraction thật trên 10 ví dụ (5 blocker / 5 non-blocker, soạn trong artefact 01) — Đông đã tự gate 9/10 (prompt v1.5.1), **còn thiếu lượt chấm chính thức của Phượng** tới 10/10
- [ ] **Acceptance pack** cùng Duy Đông: 6 câu search + expected source + 3 risk case + expected card (bằng chứng chất lượng, thay bộ EVAL cũ)
- [ ] Demo script theo demo story MVP.md (poster → form → volunteer roster) + câu thoại disclosure khi dùng fallback

## D — 18/07 tối
- [ ] 21:30 cùng Nam chạy acceptance trên live URL — chấm pass/fail từng ô DoD
- [ ] Freeze wording sau acceptance

## E — 19/07 sáng
- [ ] Chạy **UAT 12 case** trên live URL, ghi pass/fail — bảng chất lượng để pitch số thật (không claim % nếu số không ủng hộ)
- [ ] Cùng Nam làm slide (painpoint + demo story); sẵn sàng đứng demo nếu vào Top 10
