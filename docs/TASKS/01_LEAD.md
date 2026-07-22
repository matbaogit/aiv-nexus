# Nam (Lead) — checklist (re-scoped CR-011)

## ⚙️ Hệ thống & deploy (nhận từ Đức, 18/07 — Nam là người bấm deploy)

Sở hữu từ 18/07: `docker-compose.yml` · `backend/Dockerfile` · `deploy/` · `Makefile` · `scripts/` · route Traefik · live URL.

- [x] **Recreate db bằng image pgvector** — làm 18/07 đêm: volume mới, extension `vector` 0.8.5 ON, schema v2 (UUID) tạo sạch. ⚠️ api image hiện build từ working tree backend (chưa commit) — nhắc Đức/Lâm commit để build reproducible
- [x] Up service `web` — build Next OK, HTTP 200 qua domain
- [x] **Route Traefik** — đã copy vào `/run/preview-routes/`; ⚠️ phải sửa upstream `127.0.0.1` → `172.17.0.1` (Traefik chạy trong container) mới thông. Healthz + full E2E qua `https://aiv-nexus.vaic.matbao.ai` OK (test từ server, hairpin qua IP public — nhớ kiểm thêm 1 lần từ 4G/mạng ngoài thật)
- [x] Deploy thử nghiệm E2E qua domain: extract → confirm → pulse (4 cards) → search + audit OK. 2 bug ghi nhận: (1) seed v1 thiếu `confirmed_at` vỡ CHECK v2 — đã vá seed.example.json, Lâm làm bộ 04 phải kèm `confirmed_at/confirmed_by`; (2) search skeleton KHÔNG từ chối câu no-evidence (keyword match quá lỏng) — Duy Đông thay bằng FPT compose + guardrail trước acceptance
- [x] Docker build production cả 3 service; seed command 1 lần (`make seed`); guard `make reset` — ✅ đêm 18/07: Makefile up/seed/reset/smoke chạy; api+web rebuild từ code mới nhất, smoke + login flow PASS trên domain
- [x] Secret-scan history (gitleaks, 35+ commit): SẠCH — mốc 22:00 chỉ cần chạy lại nhanh trước khi public
- [ ] **20:00 RC freeze → 20:30 Nam deploy** → smoke mạng ngoài (cold start, seed tự nạp, HTTPS) → 21:30 acceptance; Đức trực fix API, deadline cứng 22:30
- [ ] README phần setup Ubuntu từ zero + env + deploy (Đức viết phần architecture/API/demo flow)
- [ ] Giữ live URL sống tới hết chấm 19/07

## A — tối 17/07 → 09:00 18/07
- [x] Phổ biến re-scope cho cả đội — ✅ qua `BRIEFING-18-07.md` (tiến độ đêm takeover + việc từng người)
- [x] ~~Duyệt 4 artefact BA~~ — **CR-023: chuyển quyền chốt cho Phượng** (hết gate Lead; Nam chỉ đọc để nắm). Thực tế gate đã qua: seed 04 nạp live, 10/10 extraction Phượng chấm xong
- [x] Xác nhận Duy Đông test FPT — ✅ đã quyết theo CR-017: FPT chưa cấp key → Gemini primary tạm, có key thì flip `AI_PRIMARY=fpt`
- [x] ~~Quyết vụ Anh↔Việt~~ — ✅ ĐÃ XONG: 6 câu BA/04 §8 là tiếng Việt sẵn; root cause thật của Q3 là evidence thiếu author → CR-022 hybrid RAG (Đông đang làm)
- [ ] Đọc kỹ rule BTC (`docs/VAIC/guide_line_teams_VAIC_2026.md` + PDF gốc nếu có) → checklist nộp bài; xác nhận thể thức **AI collaboration log** (bắt đầu thu thập NGAY — log các phiên Claude/codex đang có sẵn)
- [x] ~~Xếp lịch baseline Đức~~ — **CR-023: Đức tự chọn giờ với Phượng**, không qua Nam nữa (deadline cắt 18:00 theo PLAN-CHAM-DIEM) · mentor sync nếu có thì Nam tự xếp

## B — 18/07 sáng, CP1 11:00
- [ ] **Nộp CP1 đúng 11:00** — draft ĐÃ SẴN tại `docs/VAIC/CP1-draft.md`, chỉ soát câu chữ rồi nộp
- [ ] Giám sát luồng E2E đầu: paste→extract→confirm→Pulse chạy trước trưa
- [ ] Bắt đầu slide khung (song song, không đợi 19/07): painpoint BTC → 3 luồng → guardrail → pilot 3 tháng

## C — 18/07 chiều
- [ ] Checkpoint ~15:00: 3 luồng đủ chưa? Kích hoạt cut line nếu trễ (thứ tự trong 00_OVERVIEW)
- [ ] Review acceptance pack (6 câu search + 3 risk case + expected) của Phượng/Duy Đông

## D — 18/07 tối (mốc sống còn)
- [ ] **20:00 RC freeze** — sau đó chỉ sửa blocker
- [ ] 20:30 **Nam deploy** (nhận từ Đức — xem khối Hệ thống & deploy trên đầu file) → **21:30 chạy acceptance checklist DoD** (00_OVERVIEW) trên live URL, Nam tick từng ô
- [ ] **22:00 secret-scan toàn history** (gitleaks hoặc pattern scan; key từng lộ → rotate FPT/OpenRouter/Gemini trước) → **chuyển repo PUBLIC** → xác nhận CP2 trước 23:00
- [ ] Ghi kết quả acceptance vào file 11 (tái dùng bảng 2b làm record CP2)

## E — 19/07 sáng, nộp 11:00
- [ ] Tổng hợp nộp: slide (Nam+Phượng) · video ≤5' (Tú) · project description · **AI collaboration log** (Nam) · GitHub public · live URL
- [ ] Soát lần cuối theo checklist rule BTC rồi mới bấm nộp
- [ ] Vào Top 10 (công bố 15:30) → phân vai pitch: Nam nói, Phượng demo
