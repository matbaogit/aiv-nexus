# UI-UPGRADE — nâng UI ngang tầm mockup (Lead 18/07 tối, 1 vòng codex)

> ✅ **TRẠNG THÁI (18/07 tối, commit `ac97ee4` — Nam làm luôn theo lệnh Lead, FE đã về phân vùng Nam):**
> XONG toàn bộ đợt 1 (A3a explain · A3b tách 2 khối · A3c badge loại · A2 banner · A1/A1b KPI strip)
> + đợt 2 (B4 template · B5 CTA · B6 AuditTrail · C7 WhoIsWho · D10 footer) + **P0.9 lật seam httpApi**
> (kèm fix landmine kind số ít/nhiều của deleteRecord). Đã deploy web live: login 200, 0 badge MOCK.
> CÒN LẠI: A3d affected_work trên card (optional — Đức additive) · Phượng rà wording khối
> "UI-UPGRADE" trong `lib/wording.ts` (nhãn loại rủi ro, 2 template, CTA) trước khi quay video.

Nguyên tắc: GIỮ Design System AIV (không bê dark-gradient mockup) — "giàu" hơn bằng bố cục + mật độ
thông tin. Người thực thi chính: **Tú** (toàn bộ FE đang mở trong phiên Tú); Nam chỉ làm phần
[ISOLATED] = file MỚI + backend additive, Tú chèn 1 dòng mỗi chỗ. Mockup ref: MOCKUP-ANALYSIS.md.
Kỷ luật freeze (codex): **những gì lên video phải nằm trong build đã acceptance** — đợt 2 làm sau
acceptance thì phải re-tick ô liên quan, không thì bỏ khỏi video.

## Đợt 1 — TRƯỚC freeze (thứ tự = thứ tự cắt ngược)

| # | Việc | Ai | Trạng thái |
|---|---|---|---|
| A3a | RiskRow render `ai_explanation` (🤖 box, chỉ card có — P0.6 tồn đọng; live đã có 3 card explain, seed verify ✓) | Tú | ⬜ |
| B4/B5 | 2 nút template mẫu DÀI (thực thể khớp seed — Phượng viết lời) + CTA "Phân tích & tự động lưu trữ" + phụ đề auto-commit | Phượng + Tú | ⬜ |
| A3b | Tách 2 khối trên card: "Tác động" (alert, nền rose) / "Hành động khuyên nghị" (suggested_action, nền emerald) — ĐẦY ĐỦ cho top-3/high, card còn lại giữ compact (codex: tránh Pulse dài) | Tú | ⬜ |
| A3c | Badge LOẠI rủi ro map thuần FE từ `rules[]` (không đổi contract): R07 Quá hạn · R02 Phụ thuộc nghiêm trọng · R04 Chậm cập nhật · R06 Điểm nghẽn gấp · R01 Chờ dependency · R03 Sát hạn · R05 Thiếu thông tin — wording Phượng chốt | Tú + Phượng | ⬜ |
| A2 | `PulseBanner` — "đã quét lúc HH:MM, phát hiện N tín hiệu" | **✅ Nam đã soạn** `pulse/PulseBanner.tsx` — Tú chèn `<PulseBanner high={counts.high} atRisk={counts.at_risk} scannedAt={loadedAt}/>` | chèn 1 dòng |
| A1 | KPI strip 4 ô: Tài liệu đã cấu trúc · Tiến độ việc done/total(%) · Điểm nghẽn active · Tín hiệu rủi ro — codex xếp TRÊN B6/C7 về giá trị | Tú (data: xem A1b) | ⬜ |
| A1b | `GET /pulse` thêm key additive `counts{documents,tasks_done,tasks_total,blockers_active}` — FE PHẢI chịu được thiếu key (fallback ẩn ô) | **✅ Nam đã làm** pulse.py `[nam→duc review]`, suite 139 pass | deploy cùng RC |

## Đợt 2 — nếu còn giờ (trước acceptance; sau acceptance thì re-tick ô liên quan)

| # | Việc | Ai | Trạng thái |
|---|---|---|---|
| B6 | Bảng "Nhật ký hệ thống" cuối Inbox — collapse mặc định, limit 20, loading/error/empty, map event→câu Việt + badge màu | **✅ Nam đã soạn** `components/common/AuditTrail.tsx` + `http.audit()` — Tú chèn `<AuditTrail/>` | chèn 1 dòng |
| C7 | "Ai đang cầm việc gì" trong tab persons Kho Dữ Liệu — group owner (null→"Chưa gán"), active=chưa done, chip ≤3 +N | **✅ Nam đã soạn** `repository/WhoIsWho.tsx` — Tú chèn `<WhoIsWho tasks={snap.tasks}/>` | chèn 1 dòng |
| A3d | List việc bị chặn trên card blocker — cần field additive `affected_work` trong RiskCard (Đức propagate như source_label). OPTIONAL — kẹt thì bỏ, không chặn | Đức + Tú | ⬜ |
| D10 | Footer "AIV Nexus © 2026 · LLM: Gemini qua adapter đa nhà cung cấp" (wording thật thà — codex) | Tú | ⬜ |

## KHÔNG làm sát giờ: D9 header stats toàn cục (context fetching mới, regression cao — codex), đổi theme, chat nhiều lượt.

Codex bổ sung đã nhận: kỷ luật freeze/video · A1 ưu tiên hơn B6/C7 · FE chịu null counts · compact card ngoài top-3 ·
chip ≤3 · limit/collapse/states cho AuditTrail · task không owner → "Chưa gán" · D10 wording trung thực.
Bác 1 điểm: "≥1 card có explain phụ thuộc seed" — live đã verify 3 card có explain (top-3 by design).
