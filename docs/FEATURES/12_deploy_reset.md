> ⚠️ **RE-SCOPED theo CR-011 (17/07 tối)** — đọc Δ trong [00_INDEX.md](00_INDEX.md) + artefact `docs/BA/` trước; phần dưới chỉ tham khảo ngữ nghĩa.

# FEAT-12 — Deploy, Reset & Live URL (rubric Deployment 15%)

**Owner:** Lâm (+Đức: reset script) · **Phase:** P0 khung → P3 hoàn chỉnh, **smoke URL ≤ h32** · **Ref:** LD-D-006 · CAP-020 · rubric 15%

## Mục tiêu
`docker compose up` từ zero trên Ubuntu on-premise → demo được; live URL public có cert; reset giữa các run <10s.

## Cấu trúc
```
Dockerfile.backend · Dockerfile.frontend (multi-stage, production build)
docker-compose.yml — services: api(8100) · web(8101) · db(postgres:16, map 8102:5432)
.env.example — đủ biến, KHÔNG giá trị thật; key OpenRouter/Gemini truyền runtime, không bake vào image
scripts/reset_demo.sh — CAP-020
deploy/traefik-aiv-nexus.yml → /run/preview-routes/ (host aiv-nexus.vaic.matbao.ai; KHÔNG đụng 00-tls.yml)
```

## Yêu cầu kỹ thuật
- Internal network: api nối db qua `db:5432` (**không** dùng 8102 trong DATABASE_URL); healthcheck cho cả 3 service; migration alembic tự chạy khi api up; CORS đúng domain public.
- Cold start từ image sạch → healthy < 2 phút; seed fixture nằm trong bước reset, không trong Dockerfile.
- Port host chỉ trong dải 8100–8109 (tài nguyên chung 6 người).

## Reset (CAP-020 — destructive có chủ đích)
`reset_demo.sh`: drop schema → migrate → seed fixture v1 → verify source count+hash (CAP-002). **Không đụng** file fixture gốc. Chỉ demo — guard `ALLOW_RESET=true` trong env demo; idempotent (chạy 2 lần liên tiếp OK); log mỗi lần chạy; mục tiêu <10s.

## README (deliverable chấm điểm — viết cho người ngoài đội)
1. Yêu cầu máy (Ubuntu, Docker) → 2. clone → 3. `.env` từ `.env.example` → 4. `docker compose up -d` → 5. mở URL, demo theo 14 bước → 6. reset → 7. chạy eval 1 lệnh → 8. kiến trúc 1 hình + link docs.

## Acceptance
- Máy sạch (không node_modules/venv local) dựng được chỉ bằng README.
- `https://aiv-nexus.vaic.matbao.ai` mở từ ngoài, chạy trọn 1 vòng demo — **chậm nhất h32**, báo Lead.
- Reset giữa 2 rehearsal không sót state (chạy 2 vòng demo liên tiếp kết quả như nhau).

## DoD
Live URL + README + compose khớp đúng commit nộp CP2; ảnh/tag image cuối ghi trong README.
