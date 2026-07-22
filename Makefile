# API_HOST: workspace container của team là sibling với stack → dùng gateway 172.17.0.1;
# trên host thật / Traefik thì là 127.0.0.1
API_HOST ?= 172.17.0.1

.PHONY: up down build seed reset logs smoke

up:            ## dựng full stack (cần .env — cp .env.example .env rồi điền key)
	docker compose up -d --build

down:
	docker compose down

seed:          ## nạp fixtures/seed/*.json (idempotent)
	docker compose exec -T api python -m app.seed

reset:         ## drop schema + recreate + seed (guard ALLOW_RESET/ENVIRONMENT)
	bash scripts/reset_demo.sh

logs:
	docker compose logs -f --tail=100

# Credential demo cho smoke — CỐ Ý công khai (.env.example); nếu .env đổi thì gọi:
#   make smoke DEMO_LOGIN_EMAIL=... DEMO_LOGIN_PASSWORD=...
DEMO_LOGIN_EMAIL ?= demo@aiv.org
DEMO_LOGIN_PASSWORD ?= demodemo

smoke:         ## kiểm nhanh: healthz + guard 401 + login -> extract -> pulse -> search
	@curl -sf $(API_HOST):8100/api/v1/healthz && echo " healthz OK"
	@code=$$(curl -s -o /dev/null -w '%{http_code}' -X POST $(API_HOST):8100/api/v1/extract \
	  -H 'content-type: application/json' -d '{"content":"x"}'); \
	  if [ "$$code" = "401" ]; then echo " guard OK (extract không session -> 401)"; \
	  else echo " guard FAIL: extract không session trả $$code (mong 401)"; exit 1; fi
	@TOKEN=$$(curl -sf -X POST $(API_HOST):8100/api/v1/auth/login -H 'content-type: application/json' \
	  -d '{"email":"$(DEMO_LOGIN_EMAIL)","password":"$(DEMO_LOGIN_PASSWORD)"}' \
	  | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])") && \
	curl -sf -X POST $(API_HOST):8100/api/v1/extract -H 'content-type: application/json' \
	  -H "Authorization: Bearer $$TOKEN" \
	  -d '{"content":"Update tuần team Cộng đồng: đã lên lịch xong chuỗi countdown đăng ký sớm, đang tiếp tục việc trực hàng chờ câu hỏi thí sinh trên Circle."}' \
	  | python3 -c "import sys,json;d=json.load(sys.stdin);print(' extract OK source_id=',d['source_id'])"
	@curl -sf $(API_HOST):8100/api/v1/pulse >/dev/null && echo " pulse OK"
	@curl -sf -X POST $(API_HOST):8100/api/v1/search -H 'content-type: application/json' \
	  -d '{"question":"what is blocking registration?"}' >/dev/null && echo " search OK"
