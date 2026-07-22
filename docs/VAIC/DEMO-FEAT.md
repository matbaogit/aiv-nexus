# DEMO-FEAT — việc còn lại chia theo FEAT + kịch bản demo THỰC TẾ (live, không mock)

**Lead chốt 18/07 chiều (1 vòng codex).** Mọi kịch bản chạy trên `https://aiv-nexus.vaic.matbao.ai`
(Gemini thật, seed 04). Mockup `docs/mockup/` chỉ tham khảo bố cục/wording. Luật DoD: cached fallback
phải có badge + nói miệng; chỉ claim thứ đo được. Video 5' — thời lượng từng cảnh đã CẮT để tổng ≤4:30
(chừa chuyển cảnh/loading).

## Nghi thức TIỀN-DEMO (làm đúng thứ tự, mọi lần diễn/quay)

1. `make reset` (chạy vào **DB live** qua container api — guard `ALLOW_RESET`) → xác nhận seed 04: mở Pulse đếm card khớp UAT.
2. Mở live **incognito**: HTTPS không cảnh báo · KHÔNG badge MOCK · login demo vào được.
3. Chỉ bật `DEMO_LIVE=1` cho ĐÚNG cảnh extract cần chứng minh gọi thật (rehearsal đã cache U-01), tắt ngay sau cảnh.
4. Rehearsal xong → reset lại. **Quay video dùng đúng dữ liệu đã rehearse — cấm ứng biến câu/update mới.**

## Kịch bản SỰ CỐ chung (mốc chuyển phương án)

| Sự cố | Xử tại chỗ | Mốc bỏ cuộc → dùng video rehearsal |
|---|---|---|
| Extract 503 (LLM timeout) | KIỂM Inbox/Pulse xem đã ghi chưa rồi mới paste lại (tránh nhân đôi) — 1 lần | Lỗi lần 2 → chuyển video, nói "fail-closed, không bịa dữ liệu" |
| 401/session hết hạn | Login lại (điền sẵn) | 2 lần fail → video |
| Live 5xx / mất mạng | Đổi mạng 4G dự phòng | 3' không hồi → video |
| Reset fail / data bẩn | Chạy lại `make reset`; xác nhận đếm card | Không sạch được → video |
| Deploy sai bản | Rollback **last-safe SHA** đã acceptance (ghi SHA vào runbook lúc 21:30) | — |

---

## FEAT-01 — Inbox: trích xuất & review-sửa-xóa *(painpoint: update thủ công)*

- **Còn thiếu [Tú ~60-90']:** nút **Sửa** inline (title/owner/deadline_text — `patchRecord` có sẵn) · **xác nhận khi Gỡ** · placeholder = U-01. Verify trước freeze: sửa/gỡ xong **reload còn đúng** + audit ghi `record_updated/deleted`.
- **Demo (60s):** paste U-01 → task/blocker/decision + quote từng dòng + badge "Đã lưu · gemini" → SỬA owner 1 task → GỠ 1 item (hộp xác nhận) → "AI đề xuất, người kiểm soát, mọi thao tác có vết".
- Expected: item gỡ biến mất, Pulse phản ánh. Fallback: theo bảng sự cố (503).

## FEAT-02 — Radar: rule + AI giải thích *(painpoint: blocker lộ muộn · Team Lead)*

- **Còn thiếu [Tú]:** render `ai_explanation` (BẮT BUỘC) → banner "đã quét lúc HH:MM, N tín hiệu" → nhãn tiếng Việt cạnh mã rule (wording Phượng) → list việc bị chặn. **Cắt từ sau explain nếu kẹt giờ** — explain + evidence ổn định quan trọng hơn trang trí.
- **Demo (60s):** mở Pulse → card High R02 của **B-01 vừa paste sống ở FEAT-01** (U-01/B-01 cố ý KHÔNG nằm trong seed) → đọc nhãn + quote + 🤖 giải thích.
- Expected: card B-01 trong nhóm High — **rehearsal phải verify thứ hạng thực tế** (seed có card High khác R06/R07); lời thoại chỉ vào đúng card, không hứa "đầu danh sách" nếu rehearsal cho khác. Fallback: explain trống (fail-soft) → chỉ nói rule+quote+action, bỏ câu AI explain.

## FEAT-03 — Gộp blocker lặp liên team *(điểm khác biệt số 1)*

- **Còn thiếu [Phượng]:** soạn **update-2** (team Truyền thông, cùng vụ chặn banner, thực thể khớp seed) → **[Đông] verify sống cho merge trước rehearsal** → FREEZE nguyên văn, cấm đổi khi quay.
- **Demo (45s):** nói to + CHỈ số đếm card trên màn ("đang N card") → paste update-2 → Pulse: **vẫn N card** VÀ affected_work card đó dài ra đúng việc của team 2.
- Expected: 2 dấu hiệu cùng lúc (card không tăng + affected_work tăng). Fallback: **không xử lý trên sân khấu** — nếu rehearsal cho ra blocker mới (sim dưới ngưỡng) thì Phượng đổi wording update-2 và verify lại; lúc quay chỉ dùng cặp đã PASS.

## FEAT-04 — Memory: hỏi–đáp có nguồn + từ chối *(painpoint: context loss · Core team + Volunteer mới)*

- **Còn thiếu:** [Phượng] chốt 6 câu — cấu trúc theo mockup, thực thể theo seed 04, 2 câu brief bắt buộc → [Tú] vào `lib/wording.ts` → **[Đông] chạy cả 6 trên live TRƯỚC rehearsal**; câu nào citation lệch → Phượng đổi wording câu, không sửa engine. Freeze expected text từng câu (kể cả nguyên văn refusal).
- **Demo (45s — đã cắt còn 2 câu):** bấm câu gợi ý "chặn workshop tháng 8" → trả lời + source card (mở 1 card) → gõ câu vô tri → từ chối ĐÚNG NGUYÊN VĂN. Câu "vì sao offline" đưa vào bản quay rehearsal/slide.
- Fallback: source card không mở được → đọc quote ngay trên card, không bấm; câu nào chưa verify thì KHÔNG hỏi.

## FEAT-05 — Follow-up Action *(brief: "tập trung vào hành động")*

- **Còn thiếu:** [Tú] verify reload còn action + double-submit không nhân đôi · [Đức] audit `action_created` có actor.
- **Demo (30s, gộp cuối FEAT-02):** từ card High → "Giao follow-up" → Design Lead + hạn mai → toast "Đã giao…".
- Fallback: modal lỗi → **BỎ claim cảnh này** (không nói vòng), video rehearsal phải có sẵn cảnh reload-còn-action để ghép.

## FEAT-06 — Nền demo: seam thật + auth + reset + RC *(DoD Deployment)*

- **Còn thiếu [Tú→Nam]:** lật seam `httpApi` + commit → **deploy → SMOKE trên live → mới chốt RC SHA** (không chốt code suông). Smoke checklist sau MỖI deploy: SHA đúng · seed 04 · login · extract thật 1 lần · Pulse có card · Memory 1 câu · action reload còn · KHÔNG badge MOCK.
- **Demo (30s mở màn):** incognito → HTTPS sạch → login demo (điền sẵn, nói "account công khai cho BGK") → vào Inbox.
- Fallback: FE chết → acceptance chứng minh bằng curl API + video rehearsal.

## FEAT-07 — Trust: quote, audit, guardrail *(xuyên suốt, không màn riêng)*

- **Còn thiếu [Nam]:** chụp **screenshot `GET /api/v1/audit`** sau rehearsal làm artifact (slide + acceptance) — lời nói suông yếu.
- **Demo:** lồng lời thoại các FEAT + 1 câu chốt: "mọi thứ vừa thấy đều có vết, kể cả thao tác sửa/xóa".

---

## Run-order video (≤4:30): FEAT-06 (0:30) → 01 (1:00) → 02+05 (1:30) → 03 (0:45) → 04 (0:45) → 07 chốt (0:15)

## Thứ tự thực thi từ giờ → 20:00 freeze

1. **[Tú]** P0.9 seam → deploy → smoke (FEAT-06) → FEAT-01 (Sửa + xác nhận Gỡ) → FEAT-02 (explain → banner → nhãn → list, cắt từ sau explain).
2. **[Phượng]** 6 câu FEAT-04 + update-2 FEAT-03 + nhãn P1.5 — **xong sớm để Đông verify TRƯỚC full-rehearsal**.
3. **[Đông]** verify 6 câu + cặp merge trên live; trực lỗi biên search/explain.
4. **[Đức]** FEAT-05 biên (reload/double-submit/audit actor) + baseline ROI cho slide.
5. **[Nam]** README ∥ giám sát; 19:45 RC SHA (sau smoke) → 20:00 freeze → 21:30 acceptance (ghi last-safe SHA) → full-rehearsal → quay video → 22:xx scan SHA cuối → PUBLIC → CP2.
