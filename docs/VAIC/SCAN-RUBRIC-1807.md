# SCAN-RUBRIC — quét toàn hệ thống theo bộ THẬT 6 tiêu chí (18/07 tối, 1 vòng codex)

Phương pháp: probe live + HEAD `09df174` + working tree + JUDGE-PACK. "Điểm ước" = mức chắc ăn
nếu nộp NGAY; quản trị nội bộ theo mức bảo thủ cho tới khi có PASS artifact (codex).

| # | Tiêu chí | Ước | Có gì (verify được) | Thiếu gì → ai |
|---|---|---|---|---|
| 1 | Kỹ thuật (20) | ~13 | live HTTPS LE · 139+126 test · seed/reset · auth demo · ACCEPTANCE-RUN khung | 🔴 **README = 0 dòng** → Nam tối nay (ruột lấy từ JUDGE-PACK/PROJECT-DESCRIPTION); UAT ghi kết quả 19/07 sáng |
| 2 | AI-Native (20) | ~15 | adapter đa provider · evidence-gated auto-commit · pgvector linking + Person/Team hiện hình · hybrid RRF · rule tất định + AI explain · prompt registry | Trang "AI-Native Architecture" 1 trang → Nam+Đức, đi chung README |
| 3 | Kinh doanh/Pilot (20) | ~12 | **EVID-BASELINE số đo thật + khai báo minh bạch "mức sàn"** · PROJECT-DESCRIPTION · pilot+KPI trong PLAN-CHAM-DIEM | Slide ROI chốt số (đo phía-Nexus CÙNG flow/phương pháp với baseline) + chi phí $/tháng → Phượng+Nam, sau CP2 kịp |
| 4 | UX AI-Native (15) | ~7 ⚠ | 4 màn đúng persona · auto-commit UX · refusal tử tế · wording BA | 🔴 **seam VẪN mock — chốt chặn cả tiêu chí**; P0.5 Sửa (0 chỗ patchRecord trong Inbox) · P0.6 explain (0 chỗ trong RiskRow) · 3 component soạn sẵn chờ chèn → Tú |
| 5 | An toàn/Grounding (15) | ~12 💪 | **Q6 refusal PASS live đúng nguyên văn** (probe tối nay) · quote gate 2 lớp · audit immutable · citation⊆evidence fail-closed · chống injection | ½ trang threat-model → Đông; cảnh Q6 vào video; script "AI sai thì sao" → Nam+Phượng |
| 6 | Trình bày (10) | ~6 | Khung pitch 4' + Q&A 3 câu + fallback (JUDGE-PACK/06) · demo script có expected results | Video ≤5' (19/07 sáng SAU UAT) + **quay 1 bản fallback ngắn ngay tối nay sau acceptance** (codex) |

**Tổng ước hiện tại: ~65/100.** Trần còn lại phụ thuộc gần như hoàn toàn vào 2 chỗ: seam+UX (TC4) và README (TC1/2).

## Đường găng chốt (đã merge codex)

*(Cập nhật 18/07 tối: **Tú là UX, không code FE — toàn bộ FE code về NAM**, Tú review UX/wording. Seam ĐÃ lật trong working tree (Nam), tsc pass, kind ít/nhiều đã xử.)*
1. **[Nam — NGAY] P0.9** ✅ seam đã lật → còn: build → smoke 4 màn live, KHÔNG badge MOCK.
   **Seam fail 19:00 = NO-GO RC** (mọi cảnh demo trên mock là dữ liệu giả — không phải chuyện polish).
2. [Nam code · Tú duyệt UX] P0.5 Sửa → P0.6 explain (**chức năng trước**) → rồi mới chèn 3 component trang trí (PulseBanner/AuditTrail/WhoIsWho — cắt đầu tiên nếu sát giờ).
3. [Nam] README + trang AI-Native song song — ưu tiên **bằng chứng + link kiểm được**, không nhồi từ khóa rubric lộ liễu (codex).
4. **Vòng acceptance MINI TRƯỚC 20:00** (codex chặn: để 21:30 mới chạy lần đầu thì phát hiện lỗi code là hết cửa sửa) → 20:00 freeze → deploy RC từ SHA → `make reset` → **acceptance đầy đủ 21:30 trên đúng SHA**, ghi kết quả vào README.
5. Rehearsal (kiểm CẢ kịch bản fallback live-lỗi) → quay video fallback ngắn → scan SHA cuối → PUBLIC → CP2.
6. Sau CP2: slide ROI (#3) · threat-model (#5) · đề cương Q&A. 19/07 sáng: UAT 12 case → video chính từ flow ĐÃ PASS → nộp 11:00.

## Gate CP2 — PASS/FAIL từng ô (Nam tick, ghi người xác nhận)

☐ RC SHA = ______ (đã acceptance) ☐ URL mở incognito + login demo ☐ `IS_MOCK=false`, không badge MOCK
☐ 4 màn chạy data thật ☐ paste sống → card mọc ☐ sửa/xóa record → Pulse đổi + audit ☐ Q6 refusal nguyên văn
☐ `make reset` sạch ☐ repo PUBLIC không key (scan trên đúng SHA) ☐ README hết TODO ☐ mọi ảnh/số chụp SAU acceptance
