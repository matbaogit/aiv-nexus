"""Cấu hình đọc từ env — tên biến khớp .env.example (phần AI do Duy Đông định nghĩa)."""
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://nexus:nexus@localhost:8102/nexus")
ENVIRONMENT = os.getenv("ENVIRONMENT", "dev")  # dev | demo | production
ALLOW_RESET = os.getenv("ALLOW_RESET", "true").lower() == "true"
CORS_ORIGINS = [o for o in os.getenv("CORS_ORIGINS", "http://localhost:8101,https://aiv-nexus.vaic.matbao.ai").split(",") if o]

# --- Login demo (khối DEMO_* trong .env.example — vá gap auth /api/v1, Nam duyệt 18/07) ---
DEMO_LOGIN_EMAIL = os.getenv("DEMO_LOGIN_EMAIL", "demo@aiv.org")
DEMO_LOGIN_PASSWORD = os.getenv("DEMO_LOGIN_PASSWORD", "demodemo")
# fallback khớp frontend/src/lib/auth.ts — thiếu env thì hai bên vẫn ký ra CÙNG token
DEMO_SESSION_SECRET = os.getenv("DEMO_SESSION_SECRET", "aiv-demo-doi-secret-nay-trong-env")

AI_PRIMARY = os.getenv("AI_PRIMARY", "scripted")  # fpt | openrouter | gemini | scripted (test only)
DEMO_LIVE = os.getenv("DEMO_LIVE", "0") == "1"
NO_EVIDENCE_MESSAGE = os.getenv(
    "NO_EVIDENCE_MESSAGE", "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có."
)
# Kill-switch nhánh vector của /search (SPEC-RAG-SEARCH/CR-022): off → keyword thuần
# y hệt trước, đường rollback 1 biến. Giá trị lạ/gõ nhầm coi như off — degrade về
# đường keyword đã rehearse là hướng an toàn cho demo.
SEARCH_VECTOR = os.getenv("SEARCH_VECTOR", "on").strip().lower() == "on"
SEED_DIR = os.getenv("SEED_DIR", "fixtures/seed")
