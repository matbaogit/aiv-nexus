#!/usr/bin/env bash
# Deploy AIV Nexus từ zero trên máy có Docker (VPS Ubuntu hoặc máy dev).
# Làm: kiểm tra docker → chuẩn bị .env → build+up compose stack → chờ healthcheck
#      → seed dữ liệu synthetic (idempotent) → smoke test.
#
#   bash scripts/deploy.sh
#
# Tuỳ biến: API_HOST=172.17.0.1 bash scripts/deploy.sh   (workspace sibling container;
#           mặc định 127.0.0.1 cho VPS/host thật — giống Makefile)
set -euo pipefail
cd "$(dirname "$0")/.."

API_HOST="${API_HOST:-127.0.0.1}"

# 1. Docker + compose plugin
command -v docker >/dev/null || { echo "❌ Chưa có docker — cài: https://docs.docker.com/engine/install/"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "❌ Chưa có docker compose plugin (cần v2)"; exit 1; }

# 2. .env — tạo từ mẫu nếu chưa có, nhắc điền key rồi dừng (không deploy với key placeholder)
if [ ! -f .env ]; then
  cp .env.example .env
  echo "⚠ Đã tạo .env từ .env.example — MỞ .env ĐIỀN GEMINI_API_KEY (hoặc FPT/OpenRouter"
  echo "  + AI_PRIMARY tương ứng) rồi chạy lại: bash scripts/deploy.sh"
  exit 1
fi
if grep -q "^GEMINI_API_KEY=DIEN_KEY_THAT_VAO" .env && grep -q "^AI_PRIMARY=gemini" .env; then
  echo "⚠ AI_PRIMARY=gemini nhưng GEMINI_API_KEY còn là placeholder trong .env"
  echo "  → extract/search sẽ lỗi khi gọi LLM. Điền key thật rồi chạy lại."
  exit 1
fi

# 3. Build + up (db → api → web, compose tự chờ theo healthcheck depends_on)
echo "→ docker compose up -d --build ..."
docker compose up -d --build

# 4. Chờ API healthz (db ready + migrate xong)
echo -n "→ chờ API healthz tại ${API_HOST}:8100 "
for _ in $(seq 1 45); do
  if curl -sf "http://${API_HOST}:8100/api/v1/healthz" >/dev/null 2>&1; then echo " OK"; ok=1; break; fi
  echo -n "."; sleep 2
done
[ "${ok:-}" = "1" ] || { echo ""; echo "❌ API không lên sau 90s — xem: docker compose logs api"; exit 1; }

# 5. Seed synthetic (idempotent — chạy lại +0)
echo "→ seed dữ liệu synthetic ..."
docker compose exec -T api python -m app.seed

# 6. Smoke: healthz + guard 401 + login → extract → pulse → search (dùng target sẵn có)
if command -v make >/dev/null; then
  make smoke API_HOST="${API_HOST}"
else
  curl -sf "http://${API_HOST}:8100/api/v1/healthz" && echo " healthz OK (không có make — bỏ qua smoke đầy đủ)"
fi

echo ""
echo "✅ Deploy xong:"
echo "   Web  : http://${API_HOST}:8101   (login: xem DEMO_LOGIN_* trong .env)"
echo "   API  : http://${API_HOST}:8100/api/v1/healthz"
echo "   Public HTTPS (tuỳ chọn): trỏ reverse proxy vào 2 port trên —"
echo "   mẫu Traefik file-provider có sẵn: deploy/traefik-aiv-nexus.yml"
