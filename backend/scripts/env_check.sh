#!/usr/bin/env bash
# Kiểm tra môi trường chạy backend. In PASS/FAIL mỗi dòng, exit 1 nếu có FAIL.
# Chạy: bash backend/scripts/env_check.sh
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1

rc=0
ok()   { echo "PASS $1"; }
fail() { echo "FAIL $1 — $2"; rc=1; }

# 1. Python 3.12 + venv deps
v=$(backend/.venv/bin/python -V 2>/dev/null)
[[ "$v" == "Python 3.12"* ]] && ok "python ($v)" || fail "python" "cần 3.12 trong backend/.venv — chạy: python3 -m venv backend/.venv"

backend/.venv/bin/python -c "import fastapi, sqlalchemy, psycopg, pydantic, httpx" 2>/dev/null \
  && ok "deps" || fail "deps" "chạy: backend/.venv/bin/pip install -r backend/requirements.txt"

# 2. Docker — daemon dùng CHUNG với cả host: 'docker ps' thấy container của người khác,
#    và port publish nằm ở HOST, không phải localhost của workspace này.
DOCKER=docker
if docker info >/dev/null 2>&1; then
  ok "docker (direct)"
elif sudo -n docker info >/dev/null 2>&1; then
  DOCKER="sudo -n docker"
  ok "docker (cần sudo — mọi lệnh compose phải là 'sudo docker compose ...')"
else
  fail "docker" "không gọi được docker kể cả bằng sudo"
fi

$DOCKER compose version >/dev/null 2>&1 && ok "compose v2" || fail "compose v2" "thiếu docker compose plugin"

# 3. Port trong dải dự án (8100 API · 8101 FE · 8102 Postgres).
#    CẢNH BÁO: compose publish port lên HOST, còn workspace này là container riêng
#    → 'ss' ở đây KHÔNG thấy port host, và 'curl localhost:8100' từ đây KHÔNG tới API.
#    Nguồn sự thật là docker inspect (mục 5), không phải ss.
for p in 8100 8101 8102; do
  if ss -ltn 2>/dev/null | grep -q ":$p "; then
    echo "INFO port $p bị chiếm trong workspace này"
  fi
done
echo "INFO port host do docker quản lý — xem mục 5; ss trong workspace không phản ánh host"

# 4. Stack: api + db healthy chưa
for c in aiv-nexus-api-1 aiv-nexus-db-1; do
  st=$($DOCKER inspect "$c" --format '{{.State.Health.Status}}' 2>/dev/null)
  [[ "$st" == "healthy" ]] && ok "container $c ($st)" || echo "INFO container $c: ${st:-chưa chạy} — 'docker compose up -d' để bật"
done

# 5. Cảnh báo lệch port giữa container đang chạy và docker-compose.yml
running_port=$($DOCKER inspect aiv-nexus-db-1 --format '{{range $p, $c := .NetworkSettings.Ports}}{{range $c}}{{.HostPort}} {{end}}{{end}}' 2>/dev/null | awk '{print $1}')
if [[ -n "$running_port" && "$running_port" != "8102" ]]; then
  echo "WARN aiv-nexus-db-1 publish host port $running_port nhưng compose khai 8102."
  echo "     'docker compose up' sẽ RECREATE container. Hỏi team trước. TUYỆT ĐỐI không 'down -v' (volume dùng chung)."
fi

# 6. API trả lời chưa. Lưu ý: port publish ở HOST nên curl localhost:8100 từ workspace này
#    KHÔNG tới được — phải hỏi từ trong container.
if $DOCKER exec aiv-nexus-api-1 python -c "
import urllib.request,sys
try:
    urllib.request.urlopen('http://localhost:8000/api/v1/healthz', timeout=5)
except Exception: sys.exit(1)
" >/dev/null 2>&1; then
  ok "api /healthz"
else
  echo "INFO api /healthz chưa trả lời (container chưa chạy?)"
fi

exit $rc
