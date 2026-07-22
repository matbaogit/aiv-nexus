#!/usr/bin/env bash
# Chạy test suite trên Postgres pgvector THẬT (đã bỏ SQLite — xem tests/conftest.py).
# Host không nối được container Postgres qua localhost (shared docker daemon publish port ở máy
# daemon), nên pytest chạy TRONG container cùng docker network với db. Script tự dọn sạch.
#
#   bash backend/scripts/test_pg.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"   # repo root
NET=aiv-test-net
DB=aiv-test-db
IMG=aiv-backend-test

cleanup() { docker rm -f "$DB" >/dev/null 2>&1 || true; docker network rm "$NET" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker network create "$NET" >/dev/null 2>&1 || true
docker rm -f "$DB" >/dev/null 2>&1 || true
# POSTGRES_DB=nexus_test (KHÔNG phải nexus) — khớp guard trong tests/conftest.py:
# dbname 'nexus' bị chặn cứng để không bao giờ drop nhầm DB demo.
docker run -d --name "$DB" --network "$NET" \
  -e POSTGRES_USER=nexus -e POSTGRES_PASSWORD=nexus -e POSTGRES_DB=nexus_test \
  pgvector/pgvector:pg16 >/dev/null

docker build -f "$ROOT/backend/Dockerfile.test" -t "$IMG" "$ROOT"

for _ in $(seq 1 30); do docker exec "$DB" pg_isready -U nexus >/dev/null 2>&1 && break; sleep 1; done

docker run --rm --network "$NET" \
  -e TEST_DATABASE_URL="postgresql+psycopg://nexus:nexus@${DB}:5432/nexus_test" \
  "$IMG" python -m pytest tests -q
