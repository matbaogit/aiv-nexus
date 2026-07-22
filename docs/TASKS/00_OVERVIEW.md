# AIV Nexus — Task Board (RE-SCOPED theo CR-011, 17/07 tối)

**Scope chuẩn: [`docs/VAIC/MVP.md`](../VAIC/MVP.md) + DoD BTC ([`guide_line_teams_VAIC_2026.md`](../VAIC/guide_line_teams_VAIC_2026.md)).** Khi vênh: DoD BTC > MVP.md > artefact BA ([`docs/BA/`](../BA/)) > TASKS. CR log tại [`docs/VAIC/CR.md`](../VAIC/CR.md) (CR-011 swap canonical, CR-012 blocker đa task + giới hạn nguồn); phiếu ký sáng 17/07 bên `vaic-mba` đã ARCHIVE, không tra nữa. Sau khi Phượng chốt 4 artefact BA (CR-023 — hết gate Lead duyệt): **không đổi schema/định nghĩa blocker nữa** trừ bug nghiêm trọng (đổi = thêm CR).

## MỘT luồng E2E phải chạy
`Paste update → FPT extract (JSON contract) → validate + auto-commit Postgres (CR-015, bỏ human confirm) → vector link blocker↔task + auto-create Person/Team (CR-015) → Rule engine R01–R07 (CR-013) → Pulse 3 risk cards → Memory Search trả lời kèm source card → hậu kiểm sửa/xóa (audit)`

## Mốc thật (không còn h0–48)

| Mốc | Giờ | Phải xong |
|---|---|---|
| **A** Nền tảng | tối 17/07 → 09:00 18/07 | 4 artefact BA (Phượng chốt — CR-023) · FPT test OK · schema+seed loader · khung API · 3 màn mock |
| **B** CP1 + AI thật | 18/07 **11:00** CP1 | Nộp CP1 (Nam) · baseline đo (Đức) · extract FPT thật vào Inbox · auto-commit→DB→Pulse (CR-015) |
| **C** Đủ 3 luồng | 18/07 ~18:00 | Memory Search + evidence card · đủ R01–R07 · vector link + Person/Team auto-create (CR-015) · 3 màn nối API thật |
| **D** Phát hành | **RC 20:00 → deploy 20:30 → acceptance 21:30 → 22:00 secret-scan + repo PUBLIC → CP2 23:00** | Live URL ngoài mạng chạy trọn DoD; buffer 1h |
| **E** Nộp bài | 19/07 **11:00** | UAT 12 case · video ≤5' · slide · project description · **AI collaboration log** |

## Acceptance = DoD BTC (chấm tại mốc D, 21:30 — không dồn 19/07)
☐ Live URL mở từ mạng ngoài ☐ repo public không key ☐ seed tự nạp ☐ paste→extract→auto-commit→Postgres (CR-015) ☐ hậu kiểm: sửa/xóa 1 record → Pulse cập nhật + audit ☐ Pulse ≥3 risk cards từ rule engine ☐ 1 blocker dependency liên team + suggested action ☐ tạo follow-up action có owner/deadline ☐ Search trả ≥5 câu có source ☐ 1 câu no-evidence → "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có." ☐ audit log (extract auto-committed, record edited/deleted, action created) ☐ **LLM primary gọi thật (CR-017: Gemini tạm, FPT khi được cấp key) — case bypass-cache, audit lưu provider/request-id** ☐ README đủ (arch, setup, env, demo flow, pilot plan) ☐ **không có badge MOCK trên live (seam = httpApi)** ☐ **demo account login được từ mạng ngoài, BGK không kẹt** *(2 ô bổ sung theo brief — MVP.md khối "Bổ sung theo brief CP1")*

## Cut line (quyền Nam; khi vỡ tiến độ, cắt từ trên xuống)
1) Action UI → form tối giản; 2) R04/R05 (giữ R01/R02/R03/R06); 3) Search 6 câu → đúng 5 câu DoD; 4) polish Pulse card.
**Không bao giờ cắt:** FPT gọi thật · validate gate (CR-015 thay confirm gate: record fail-validate/thiếu quote không vào Pulse/Search) · `source_quote` cho fact AI · no-evidence refusal · live URL · audit log (gồm hậu kiểm).

## Guardrail (MVP.md — vi phạm = bug)
AI chỉ extract fact có trong source · fact AI nào cũng có `source_quote` · không rõ → `null` + `missing_information`, không đoán · auto-commit chỉ khi qua validate + quote thật, người hậu kiểm sửa/xóa (CR-015 — thay human confirm) · AI không tự gửi message/đổi deadline/giao việc · search không nguồn thì từ chối · không data thật AIV.

## Hạ tầng & quy tắc (giữ nguyên)
Port 8100 API · 8101 FE · 8102 Postgres (map 5432). URL: `aiv-nexus.vaic.matbao.ai` (Traefik, HTTPS sẵn). Stack: **FastAPI + Postgres 16 + Next.js + FPT Serverless Inference** (fallback OpenRouter/Gemini qua adapter — bác gợi ý Node.js/Nginx). Git: không branch, commit ngay, cấm `git add -A` (xem `CLAUDE.md`). **FPT credit hết 19/07 → mọi call qua adapter + cache, chỉ bypass cache khi demo/acceptance.**

> **📌 SÁNG 18/07 ĐỌC TRƯỚC: [BRIEFING-18-07.md](BRIEFING-18-07.md)** — tiến độ đêm takeover + việc từng người theo ưu tiên + mốc giờ hôm nay.

## Ai làm gì (CHÚ Ý: Đức ↔ Lâm đã SWAP theo sở trường)
| Người | File | Trọng tâm |
|---|---|---|
| Nam (Lead) | `01_LEAD.md` | Scope/duyệt artefact, CP1, mentor sync, release+public, pitch, AI collab log, **hệ thống/Docker/deploy/live URL (nhận từ Đức 18/07)** |
| Phượng (BA) | `02_BA_PHUONG.md` | **4 artefact trong 90'**, duyệt seed, wording, UAT, demo story |
| Duy Đông (AI) | `03_AI_DUYDONG.md` | FPT driver, prompt extract + search, guardrail, JSON validate, **nhận từ Lâm 18/07 (CR-018): linking/dedupe + Person/Team (backend) + engine.py sync CR-013/CR-016** |
| **Lâm** (DEV) | `05_BE2_LAM.md` | **Schema, seed loader, retrieval; seed.py + fixtures theo CR-014** (rule engine + pgvector/Person/Team → Đông theo CR-018) |
| **Đức** (DEV) | `04_BE1_DUC.md` | **API orchestration, audit, stability, baseline, CR-015 auto-commit/hậu kiểm** (Docker/deploy → Nam 18/07) |
| Tú (UX) | `06_FE_TU.md` | **UX review/wording/duyệt giao diện + deck/video** (18/07 tối: Tú là UX, KHÔNG code FE — code `frontend/` về Nam) |
