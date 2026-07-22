# Tú (UX/UI) — checklist (re-scoped CR-011)

Từ 7 surface → **3 màn hình** (MVP.md). Không dashboard/chart ngoài 3 painpoint. Production build, port 8101. Next.js hiện có ở root repo — tiếp tục trên đó.

🌅 **SÁNG 18/07** (đêm qua Nam takeover phần nối API + login, xem `BRIEFING-18-07.md`):
1. ⚠ **Seam đang bật mock trong tree** (`lib/api/index.ts`: `IS_MOCK=true` em flip để dev) — trước khi build/deploy PHẢI flip lại `httpApi` + `IS_MOCK=false`. Bản live hiện tại vẫn là API thật — đừng build đè từ tree đang mock.
2. ⚠ Khi flip: bỏ mapping số ít trong `remove()` của Inbox (`"task"/"blocker"/"decision"`) — backend cần SỐ NHIỀU `"tasks"/...`, giữ nguyên là nút Gỡ 404. (Hoặc đổi chữ ký `deleteRecord` của mock theo số nhiều cho khớp `http.ts`.)
3. Commit WIP đang dở: pulse RiskRow/RiskSummary, `wording.ts`, `login/page.tsx`, `globals.css`.
4. Review 2 commit đêm qua trên phần của em: `c75eb31` (WIP bị chốt hộ) + `37610f6`/`b463057` (nối API + login /auth/*).

## A — tối 17/07 → 09:00 18/07
- [ ] **Màn 1 — Inbox**: ô paste update → kết quả extraction (completed/tasks/blockers/decisions + missing_information) → sửa/Reject → **Confirm**; badge `Draft` trước confirm
- [ ] **Màn 2 — Pulse**: 3+ risk cards (High đỏ / At Risk vàng / Watch xám) — mỗi card: nội dung alert + **evidence quote** + suggested action + nút "tạo follow-up action" (owner+deadline); khu confirmed items
- [ ] **Màn 3 — Memory**: ô hỏi → câu trả lời + **source card** (quote + link nguồn); state "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."
- [ ] Mock theo OpenAPI Đức publish; gỡ mock khi nối thật

## B — 18/07 sáng
- [x] Nối Inbox → `POST /extract` thật — ✅ đêm 18/07 (Nam B2); ~~/records/confirm~~ bỏ theo CR-015, thay bằng nút hậu kiểm "Gỡ khỏi bộ nhớ" (PATCH sửa: client `http.ts` sẵn, UI tùy em thêm)
- [x] Nối Pulse → `GET /pulse` — ✅ (kèm refetch sau tạo action)

## C — 18/07 chiều
- [x] Nối Memory → `POST /search` + form action → `POST /actions` — ✅ đêm 18/07
- [◐] Badge hệ thống — refusal đúng câu cố định ✅; **badge resilience khi fallback CÒN THIẾU** (hiện mới có text `AI: {provider}` — CR-019 chê lộ kỹ thuật, làm badge tử tế theo wording Phượng)
- [◐] Wording theo bản Phượng — danh sách đề xuất SẴN ở `docs/WORDING-REVIEW.md` (CR-019), chờ Phượng chốt chữ rồi áp
- [x] Production build chạy sau Traefik — ✅ đang live

## D — 18/07 tối
- [ ] 20:00 UI freeze — sau đó chỉ sửa blocker; 21:30 dự acceptance (fix hiển thị nếu fail)

## E — 19/07 sáng
- [ ] **Quay video demo ≤5 phút** (owner chính): theo demo story của Phượng — paste update poster → extract → confirm → Pulse chỉ ra dependency chặn 2 việc → search "what is blocking registration?" + "why offline?" → 1 câu no-evidence refusal; quay trên live URL
- [ ] Screenshot cho slide; hỗ trợ Nam đóng gói nộp
