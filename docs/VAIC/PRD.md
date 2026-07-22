# PRD — AIV Nexus (v2 · 18/07 tối · theo RUBRIC THẬT)

> **Vai trò file:** danh mục yêu cầu sản phẩm DUY NHẤT còn hiệu lực — trả lời "làm gì, vì bao nhiêu điểm,
> xong chưa, ai làm". Điểm: [RUBRIC.md](RUBRIC.md) (6 tiêu chí/100đ) · hành động theo tiêu chí:
> [PLAN-CHAM-DIEM.md](PLAN-CHAM-DIEM.md) · scope kỹ thuật chi tiết: [MVP.md](MVP.md) · cam kết đã nộp:
> [brief_cp1.md](brief_cp1.md) · demo: [DEMO-FEAT.md](DEMO-FEAT.md). `docs/PRD.md` cũ = SUPERSEDED.
> Trạng thái: ✅ xong & verify · ◐ đang làm · ⬜ chưa. Cập nhật trạng thái = sửa thẳng file này.

## 1. Sản phẩm trong một đoạn

AIV Nexus biến update/meeting note tự do của tổ chức nhiều team + volunteer luân phiên thành **dữ liệu
vận hành có cấu trúc kèm nguồn dẫn** (task/blocker/decision/owner/deadline), **tự phát hiện rủi ro**
bằng rule engine tất định + AI giải thích, và cho **hỏi đáp có bằng chứng** — không nguồn thì từ chối.
4 persona: Team Lead/PM · Core team · Volunteer mới · Ban điều hành (chi tiết brief_cp1.md).

## 2. MVP = 5 luồng P0 (tất cả ĐÃ LIVE trên aiv-nexus.vaic.matbao.ai)

| # | Luồng | Trạng thái |
|---|---|---|
| 1 | Paste → AI trích xuất (+quote) → **auto-commit** → sửa/gỡ hậu kiểm | ✅ (Gemini thật; Sửa inline ✅ 18/07 tối) |
| 2 | Radar R01–R07 + AI nhận định + nguồn sự kiện trên card | ✅ (explain top-3, source_label) |
| 3 | Giao follow-up action từ card (owner + hạn) | ✅ |
| 4 | Memory hỏi–đáp hybrid retrieval + citation-gate + refusal nguyên văn | ✅ |
| 5 | Gộp blocker lặp liên team (dedupe vector) + auto Person/Team | ✅ (verify sống) |
| + | Kho Dữ Liệu 7 tab (CR-025) — admin view / extend business | ✅ read-only |

## 3. MUST-HAVE — thiếu là MẤT ĐIỂM TRỰC TIẾP (xếp theo tiêu chí × điểm)

### #1 Chất lượng triển khai kỹ thuật — 20đ
| Must-have | Trạng thái | Owner |
|---|---|---|
| Live URL HTTPS + login demo hoạt động từ mạng ngoài | ✅ | Nam |
| **README hoàn chỉnh** (setup-từ-zero, env, demo credential, kiến trúc, demo flow, pilot) — cũng là đầu vào vòng 1 AI SƠ LOẠI | ⬜ ≤21:00 | Nam + Đức |
| Repo PUBLIC sau secret-scan SHA cuối | ⬜ ~22:30 | Nam |
| Test suite PG xanh tại RC (139 lúc rà gần nhất) + acceptance DoD tick trên live 21:30 | ◐ | Nam chấm |
| Seed idempotent + `make reset` 1 lệnh | ✅ | Lâm |
| **UAT 12 case chạy thật, ghi pass/fail** (bảng kết quả = bằng chứng chấm) | ⬜ 19/07 sáng | Phượng |
| Fix retrieval Q3 (UAT-08) — no-go gate 19:00 | ◐ | Lâm |
| Bằng chứng vận hành vào README (codex): healthz, **latency extract/search đo lúc acceptance 21:30**, cơ chế fail-soft/rollback (last-safe SHA) | ⬜ 21:30→22:30 | Nam |

### #2 Kiến trúc AI-Native & Đổi mới — 20đ
| Must-have | Trạng thái | Owner |
|---|---|---|
| Adapter đa provider (đổi 1 env; bằng chứng: audit `provider` 2 giá trị cùng ngày) | ✅ | Đông |
| Evidence-gated auto-commit + hậu kiểm (CR-015) · pgvector linking/dedupe · rule tất định + AI chỉ giải thích | ✅ | — |
| **1 trang "AI-Native Architecture"** trong README/description — giám khảo thấy kiến trúc trong 30s | ⬜ ≤21:00 | Nam + Đức |
| Case bypass-cache khi demo (DEMO_LIVE=1 đúng cảnh) + audit provider/request-id | ✅ cơ chế, ⬜ đưa vào acceptance/video | Nam |

### #3 Khả thi kinh doanh & Pilot — 20đ ⚠ YẾU NHẤT
| Must-have | Trạng thái | Owner |
|---|---|---|
| **BASELINE tự động (CR-026)** → `BASELINE.md`: X phút tay → Y giây Nexus (hệ số khai báo rõ; cắt 18:00 — trễ thì tính tay từ chính hệ số, CẤM placeholder) | ◐ | Đức |
| **ROI có CÔNG THỨC + đầu vào** (codex): quy mô pilot (số team/update mỗi tuần) × phút-tay-tiết-kiệm × chi phí giờ NHÂN SỰ − chi phí AI/VPS (~$X/tháng) → payback; mọi giả định ghi rõ ngay cạnh số | ⬜ vào slide + BASELINE.md | Phượng + Đức |
| **Pilot 3 tháng có mốc**: T1 = 1 chương trình AIV thật (chủ pilot = track owner) → T2 = 3 team → T3 = đo lại KPI (thời gian dựng bức tranh, blocker phát hiện sớm, % câu có nguồn) + **go/no-go cuối kỳ**; data thật chỉ vào khi có consent (người duyệt: AIV) — demo = synthetic ghi rõ | ⬜ slide 19/07 ≤10:30 | Phượng + Nam |

### #4 UX AI-Native & Thiết kế — 15đ
| Must-have | Trạng thái | Owner |
|---|---|---|
| Seam = API thật, KHÔNG badge MOCK trên live (env-switch) | ✅ | Nam |
| 3 màn + Kho: auto-commit UX (dán là xong), refusal tử tế, sửa/gỡ tại chỗ, AI nhận định + tách Tác động/Hành động + KPI strip + banner quét | ✅ 18/07 tối | Nam |
| **Phượng rà wording khối UI-UPGRADE** (nhãn loại rủi ro, 2 template, CTA, "Chat Zalo (giả định)") trước khi quay video | ⬜ | Phượng |
| Câu chuyện UX trong pitch: "không phải học AI — dán tin nhắn như vẫn dán" | ⬜ vào script | Nam |

### #5 An toàn AI, Grounding & Tin cậy — 15đ 💪 MẠNH NHẤT — PHẢI PHÔ RA
| Must-have | Trạng thái | Owner |
|---|---|---|
| Cơ chế: quote gate 2 lớp · citation⊆evidence fail-closed · refusal nguyên văn · audit append-only + immutability trigger · hậu kiểm có vết · fail-soft toàn tuyến · escape chống injection | ✅ TẤT CẢ ĐÃ CÓ | — |
| **½ trang guardrail/threat-model** — kể thứ ĐÃ CÓ **và giới hạn còn lại nói thật** (codex): chưa RBAC, chưa chính sách PII/retention (synthetic nên chưa cần — pilot mới xử), injection đã escape, trích dẫn sai → refuse | ⬜ tối nay ≤22:00 | Đông |
| **Cảnh Q6 máy TỪ CHỐI** trong video + demo sửa/gỡ record ("AI sai thì sao?") | ⬜ vào video/script | Nam + Tú |

### #6 Trình bày & Bảo vệ — 10đ
| Must-have | Trạng thái | Owner |
|---|---|---|
| Video ≤5' theo DEMO-FEAT (UAT pass TRƯỚC, quay flow ĐÃ pass) | ⬜ 19/07 sáng | Tú |
| Pitch 4': painpoint 30s → demo 2' → guardrail 45s → ROI/pilot 45s + đề cương Q&A 2' — **4 câu tủ** (codex +1): "AI sai thì sao?" · "khác gì Notion/Slack+GPT?" · "dữ liệu thật & quyền truy cập?" · "**ROI đo thế nào?**" | ⬜ 19/07 ≤10:30 | Nam + Phượng |
| **Project description TỰ ĐỨNG ĐƯỢC** — 6 tiêu chí = **6 câu có bằng chứng/link** (không chỉ nhắc từ khóa — codex) | ⬜ 19/07 ≤10:30 | Nam |
| Fallback: video + screenshot nếu live lỗi giữa pitch, câu chuyển cảnh soạn sẵn | ⬜ | Nam |

## 4. NICE-TO-HAVE — chỉ làm khi must-have tiêu chí tương ứng đã xanh (xếp theo điểm ÷ công)

| # | Việc | Phục vụ | Điều kiện |
|---|---|---|---|
| N1 | Rule `repeated_blocker` cross-team (mockup, 8 từ khóa ≥2 team) — khớp nguyên văn brief "blocker lặp lại ở nhiều team" | #2, #3 | Sau code-freeze chỉ khi là fix-blocker; thực tế = sau CP2, có test |
| N2 | Notifications (chuông rủi ro — contract đã có trong http.ts, Đức đang làm) | #4 | Xong trước freeze thì lên, không thì ẩn nút — KHÔNG demo thứ chưa verify |
| N3 | "Phân Tích Chiến Lược AI" (báo cáo CRO cho Ban điều hành — mockup) | #2, #3 pitch | Sau CP2, trước nộp nếu đêm suôn |
| N4 | A3d: card blocker list việc bị chặn (field additive) | #4 | Đức rảnh |
| N5 | Blocker `resolved` status (thay vì ẩn nút tháo gỡ) | #4 | Roadmap — nói trong pitch, không code |
| N6 | Bối cảnh demo mới (file "Bối cảnh demo thực tế") thay seed — 6 vênh phải sửa theo review 18/07 | #6 narrative | CHỈ sau CP2 + Phượng duyệt + re-verify 8 câu; trước đó dùng làm lời thoại |
| N7 | Persona switcher, màn onboarding volunteer, header stats | #4 | Roadmap — không làm trong thi |

## 5. Non-goals & KHÔNG-CLAIM khi pitch (nói "roadmap")
Tích hợp Slack/Notion/Zalo thật · notification đẩy ra ngoài · SSO/RBAC · knowledge graph/multi-agent ·
chấm điểm/ranking volunteer · dashboard analytics · upload file · chat đa lượt · progress % thật của task
(UI đang quy đổi từ status — không claim là tiến độ đo được).

## 6. Nhịp còn lại (khớp PLAN-CHAM-DIEM sau codex)
**CODE freeze 20:00** (docs/slide/README sửa được tới lúc nộp) · no-go gate 19:00 cho fix muộn ·
acceptance 21:30 → ghi kết quả vào README · scan SHA cuối → PUBLIC → CP2 23:00 ·
19/07 sáng: UAT 12 → video → description → checklist-nộp của Nam → 11:00 bấm nộp.
