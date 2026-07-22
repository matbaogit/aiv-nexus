# AIV Nexus — bộ nhớ vận hành có bằng chứng cho đội tình nguyện

Dán update/biên bản họp vào một chỗ — máy tự trích **task / blocker / quyết định** (kèm nguyên văn
trích dẫn), tự phát hiện rủi ro theo luật tất định, trả lời câu hỏi vận hành **chỉ khi có nguồn**,
và **từ chối khi không có bằng chứng**. Không chatbot, không bịa.

**Live demo:** https://aiv-nexus.vaic.matbao.ai · Đăng nhập: `demo@aiv.org` / `demodemo`
*(tài khoản demo công khai CÓ CHỦ ĐÍCH cho ban giám khảo; dữ liệu 100% synthetic)*

**Số đo nhanh:** 208 test tự động trên Postgres thật · trích 1 nguồn median **5.6s** · dựng cả bức
tranh 14 nguồn ≈ **1.3 phút** (đo thật) so với ~21 phút thao tác tay (ước lượng có nhãn — xem
[BASELINE](docs/VAIC/BASELINE.md)) — giảm **~16×** · Pulse trả lời trong **83ms**.

---

## 1. Vấn đề

Đội tình nguyện 20–40 người vận hành qua tin nhắn rời rạc: update nằm trong chat, blocker lộ ra khi
đã muộn, người mới hỏi lại chuyện đã chốt. Ba painpoint: **ghi chép thủ công**, **rủi ro lộ muộn**,
**mất ngữ cảnh khi hỏi lại**.

## 2. Kiến trúc hệ thống

```mermaid
flowchart LR
    FE["Web (Next.js)<br/>Inbox · Pulse · Memory · Kho dữ liệu"] -->|"/api/v1 (Traefik)"| API["FastAPI<br/>orchestration · auth · audit"]
    API --> DB[("Postgres 16 + pgvector<br/>5 entity · audit append-only<br/>immutability trigger")]
    API --> ADP["AI Adapter (llm/)<br/>FPT / Gemini / OpenRouter<br/>cache · fallback · prompt registry"]
    ADP --> LLM["LLM provider<br/>(đổi bằng 1 biến env)"]
    RULE["Rule engine R01–R07<br/>TẤT ĐỊNH — không AI"] --> API
```

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| `frontend/` | Next.js (App Router) | 3 màn painpoint + màn quản trị; gọi API thật (không mock) |
| `backend/app/` | FastAPI + SQLAlchemy | Orchestration, evidence gate, auto-commit, hậu kiểm, audit |
| `backend/app/rules/` | Python thuần | Rule engine R01–R07 **tất định** — risk không do AI quyết |
| `llm/` | Adapter riêng | Đa provider, cache-first, prompt registry có version (v1.6.x), log call |
| Postgres + pgvector | 1 container | 5 entity + embedding 3072d (dedupe/linking) + audit bất biến |

## 3. Kiến trúc AI-Native (chỗ nào LLM, chỗ nào tất định — và vì sao)

| Bước | LLM hay tất định? | Vì sao |
|---|---|---|
| Trích task/blocker/quyết định từ text | **LLM** (structured output theo contract) | Ngôn ngữ tự nhiên tiếng Việt — việc LLM giỏi nhất |
| **Evidence gate**: `source_quote` phải là chuỗi con NGUYÊN VĂN của nguồn (NFC-normalize) | **Tất định** | Fact không trích được từ nguồn → **không bao giờ chạm DB**. Không fuzzy-match (fuzzy = cửa cho AI bịa bằng chứng) |
| Auto-commit + hậu kiểm (CR-015) | **Tất định** | Qua đủ 2 gate (schema + evidence) mới confirmed; người sửa/xóa SAU, mọi sửa đổi có vết audit |
| Gộp blocker trùng, link blocker↔task, Person/Team | **pgvector** (cosine trên embedding) | Vector chỉ **LINK record đã có** — không bao giờ tạo fact mới |
| Chấm mức rủi ro (watch/at_risk/high) | **Tất định** (R01–R07, so hạn theo ngày VN) | Demo lặp lại ra cùng kết quả; judge bấm lại không lệch |
| Giải thích risk card | **LLM** — chỉ điền `ai_explanation` | AI *giải thích* nhãn, không *quyết* nhãn |
| Trả lời Memory Search | **LLM** compose trên evidence đã retrieve (keyword ∪ vector, có kill-switch `SEARCH_VECTOR`) | Citation ⊄ evidence → **từ chối trả lời** (fail-closed 2 lớp) |

Đổi provider = đổi 1 biến env (`AI_PRIMARY`), có fallback order + cache; mọi call ghi
`provider` + `request_id` thật vào audit — chứng minh được "gọi LLM thật" bằng log.

## 4. API

OpenAPI đầy đủ: `GET /openapi.json` (Swagger UI `/docs`). Chi tiết luồng + sơ đồ:
[backend/API-FLOW.md](backend/API-FLOW.md).

| Endpoint | Auth | Chức năng |
|---|---|---|
| `POST /api/v1/auth/login` · `/logout` | public | Session HMAC cookie (dùng chung scheme với web) |
| `POST /api/v1/extract` | 🔒 session | Paste → LLM trích → evidence gate → **auto-commit** → read-back `record_ids` |
| `PATCH/DELETE /api/v1/records/{kind}/{id}` | 🔒 session | **Hậu kiểm**: sửa/xóa record đã lưu, có audit từng thao tác |
| `POST /api/v1/tasks` | 🔒 session | Tạo việc **tay** (form Kho Dữ Liệu) → `confirmed` ngay, không cần trích dẫn; ngày sai → 422 |
| `GET /api/v1/pulse` | public | Risk cards (R01–R07) + AI explain top-3 + KPI counts |
| `POST /api/v1/search` | public | Hỏi tiếng Việt → trả lời CÓ NGUỒN hoặc từ chối nguyên văn |
| `POST /api/v1/actions` (GET public) | 🔒 session | Giao follow-up action (audit kèm người giao) |
| `GET /api/v1/repository` | 🔒 session | Snapshot 7 nhóm thực thể cho màn quản trị |
| `GET /api/v1/audit` · `/healthz` | public | Vết thao tác · health |

Đọc (pulse/search/audit) **public có chủ đích** cho giám khảo; mọi endpoint **ghi** đòi session —
401 nổ TRƯỚC khi chạm DB/LLM. Lỗi provider/timeout → 1 câu tiếng Việt tử tế
(budget env: extract 45s · search 30s · explain 8s · embed 8s), **không bao giờ lộ stacktrace**.

## 5. Luồng demo (đúng thứ tự video)

1. **Inbox** — dán update mở màn (poster chặn 3 việc) → máy trích blocker + task, **tự lưu**, kèm
   nguyên văn trích dẫn; F5 vẫn còn. Sửa/gỡ ngay trên UI (hậu kiểm).
2. **Pulse** — card **High** mọc trước mắt: 1 blocker chặn 3 việc của nhiều team (R02), có bằng
   chứng + đề xuất hành động + 🤖 giải thích.
3. **Gộp blocker liên team** — paste update thứ 2 cùng điều kiện chặn → **không sinh card trùng**,
   gộp vào blocker sẵn có (điểm khác biệt số 1).
4. **Memory** — hỏi tiếng Việt → trả lời + source card bấm về nguồn; câu không có dữ liệu
   ("ngân sách?") → **"Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."** — không bịa số.
5. **Follow-up** — từ card High giao việc cho Design Lead, hạn mai → audit ghi ai giao, giao ai.

## 6. An toàn AI, Grounding & Độ tin cậy

- **Không có đường nào từ output AI → trạng thái confirmed mà né được evidence gate** — `state`
  không nằm trong schema output của model; "hãy đánh dấu confirmed" trong text dán vào là vô nghĩa.
- `source_quote` bắt buộc trên MỌI fact; citation ⊆ evidence là gate cứng, vi phạm → từ chối.
- `source_documents` + `audit_log` **bất biến ở tầng DB** (trigger Postgres chặn UPDATE/DELETE).
- **"AI sai thì sao?"** — hậu kiểm: sửa/gỡ record ngay trên UI, mọi thao tác có vết audit; bản ghi
  gốc không bao giờ bị ghi đè.
- Fail-soft toàn tuyến: provider chết → extract trả 503 một câu + audit `extraction_failed`; search
  hạ về từ chối; pulse hiện card không kèm AI. Demo không bao giờ trắng màn.
- Secret chỉ qua env (`.env` bị gitignore `.env*`); repo public sau khi quét toàn bộ lịch sử.

## 7. Số liệu đo được

| Chỉ số | Giá trị | Nguồn |
|---|---|---|
| Test tự động (Postgres + pgvector thật, không SQLite) | **208 pass** (30 file, `test_pg.sh` 19/07) | `backend/tests/` |
| Trích 1 nguồn → record confirmed | median **5.6s** (41 call thật) | [BASELINE.md](docs/VAIC/BASELINE.md) |
| Dựng bức tranh 14 nguồn | ≈ **78s** | như trên |
| Thao tác tay tương đương | ~21 phút / 53 thao tác (**ước lượng** op-count, mức sàn) | như trên |
| `GET /pulse` | 83 ms | bấm giờ live |

> Số phía người là **ước lượng** op-count trên kịch bản synthetic + giả định thời gian khai báo,
> **không phải đo bấm giờ**, và là **mức sàn**. Phía máy là số đo thật trên live.

## 8. Cài đặt & vận hành

**Yêu cầu duy nhất:** máy có Docker (compose v2) + 1 API key LLM (Gemini/FPT/OpenRouter).

### Deploy từ zero — 1 lệnh

```bash
git clone https://github.com/namlt/aiv-nexus.git && cd aiv-nexus
bash scripts/deploy.sh      # lần 1: tự tạo .env → dừng nhắc điền GEMINI_API_KEY
# điền key vào .env xong chạy lại:
bash scripts/deploy.sh      # build + up stack → chờ healthz → seed → smoke test
```

Script kết thúc bằng smoke tự động (healthz → guard 401 → login → extract gọi LLM thật →
pulse → search) — in ` OK` từng bước là hệ thống sẵn sàng tại `http://localhost:8101`.

### Compose stack (docker-compose.yml)

| Service | Image/Build | Port host | Ghi chú |
|---|---|---|---|
| `db` | `pgvector/pgvector:pg16` | `172.17.0.1:8102` | **cố ý KHÔNG bind 0.0.0.0** (siết security 18/07); volume `pgdata` giữ dữ liệu |
| `api` | `backend/Dockerfile` (FastAPI) | `8100` | chờ `db` healthy mới lên; healthcheck `/api/v1/healthz` |
| `web` | `frontend/` (Next.js) | `8101` | chờ `api` healthy mới lên |

Thứ tự dựng tự động theo healthcheck: `db → api → web` — không cần chờ tay.

### Vận hành hằng ngày (Makefile)

```bash
make up      # dựng/khởi động lại full stack
make seed    # nạp kịch bản synthetic (idempotent — chạy lại +0)
make smoke   # kiểm nhanh end-to-end (healthz → 401 guard → login → extract → pulse → search)
make reset   # về trạng thái seed sạch để demo lại (guard ALLOW_RESET + chặn production)
make logs    # tail log cả stack
```

Trong workspace dev (container sibling): thêm `API_HOST=172.17.0.1` cho `smoke`/`deploy.sh`.

### Public HTTPS qua Traefik (tuỳ chọn)

Bản live `aiv-nexus.vaic.matbao.ai` route bằng Traefik file-provider — mẫu có sẵn tại
[`deploy/traefik-aiv-nexus.yml`](deploy/traefik-aiv-nexus.yml): copy vào thư mục rules của
Traefik, đổi `Host(...)` thành domain của bạn (cert Let's Encrypt tự cấp qua `certResolver`);
upstream trỏ 2 port host `8100` (API, `PathPrefix /api`) và `8101` (web). Reverse proxy khác
(nginx/Caddy) chỉ cần map tương tự.

### Biến env chính (đầy đủ + chú thích: [.env.example](.env.example))

`AI_PRIMARY` (fpt/gemini/openrouter) · `AI_FALLBACK_ORDER` · `SEARCH_VECTOR` (kill-switch
hybrid retrieval) · `LLM_*_TIMEOUT_S` · `NO_EVIDENCE_MESSAGE` (câu từ chối cố định) ·
khối `DEMO_LOGIN_*` + `DEMO_SESSION_SECRET` (**đổi secret này ở .env thật khi deploy nơi khác**) ·
`ALLOW_RESET`/`ENVIRONMENT` (guard reset).

## 9. Tính khả thi & Lộ trình Pilot

Chủ pilot: chính AIV (track owner ra đề). 3 tháng: tháng 1 chạy 1 chương trình thật → tháng 2 mở
rộng 3 team → tháng 3 đo lại KPI (thời gian dựng bức tranh, số blocker phát hiện sớm, % câu trả
lời có nguồn). Chi phí vận hành **ước tính ~$25–40/tháng cho quy mô 100 tình nguyện viên** (1 VPS
4 vCPU/8–16GB + Gemini 3 Flash & Embedding 2 theo lượt dùng). Dữ liệu thật chỉ vào pilot khi có
consent — bản demo dùng synthetic và ghi rõ như vậy.

## 10. Giới hạn biết trước (roadmap — nói thật, không giấu)

- `deadline_text` → ngày chuẩn hóa cho record **paste sống** chưa tự quy đổi (cần parser ngày tiếng
  Việt) — rule hạn im lặng với record paste, seed không ảnh hưởng.
- AI explain chỉ chạy top-3 card (giữ Pulse nhanh) — lazy-load phần còn lại là bước sau.
- Chưa RBAC/đa vai trò — 1 tài khoản demo (ngoài scope MVP có chủ đích).

---

*Đội 6 người · VAIC 2026 · docs kiến trúc chi tiết: [backend/API-FLOW.md](backend/API-FLOW.md) ·
quyết định thay đổi: [docs/VAIC/CR.md](docs/VAIC/CR.md) · tiêu chí bám theo:
[docs/VAIC/RUBRIC.md](docs/VAIC/RUBRIC.md)*
