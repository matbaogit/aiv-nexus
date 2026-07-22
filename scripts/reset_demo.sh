#!/usr/bin/env bash
# Reset demo (CAP demo.reset): drop schema -> create_all -> seed. Guard kép: ALLOW_RESET + ENVIRONMENT.
set -euo pipefail
cd "$(dirname "$0")/.."

ENVIRONMENT="${ENVIRONMENT:-dev}"
if [ "${ALLOW_RESET:-true}" != "true" ] || [ "$ENVIRONMENT" = "production" ]; then
  echo "❌ reset bị chặn (ALLOW_RESET=$ALLOW_RESET, ENVIRONMENT=$ENVIRONMENT)"; exit 1
fi

echo "→ drop + recreate schema..."
docker compose exec -T db psql -U "${POSTGRES_USER:-nexus}" -d "${POSTGRES_DB:-nexus}" \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
echo "→ create tables + seed..."
docker compose exec -T api python -m app.seed
docker compose exec -T api python -c "
import json
from app.db import SessionLocal
from app.models import AuditLog
db = SessionLocal(); db.add(AuditLog(event='demo_reset', detail='{}')); db.commit()"
echo "✅ reset xong"
