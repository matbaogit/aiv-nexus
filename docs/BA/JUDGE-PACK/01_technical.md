# ① Chất lượng triển khai kỹ thuật — 20đ

**Tuyên bố:** Sản phẩm chạy thật trên internet, có kiểm thử tự động, hạ tầng đã siết bảo mật — không phải prototype localhost.

## Bằng chứng (verify trực tiếp trên live 18/07)

| Hạng mục | Bằng chứng |
|---|---|
| Live URL HTTPS | `https://aiv-nexus.vaic.matbao.ai` mở từ mạng ngoài, có cert, tự chuyển `/login` (HTTP 200) |
| Đăng nhập demo | `demo@aiv.org` / `demodemo` |
| API chạy thật | `GET /api/v1/pulse` → 200, trả các thẻ rủi ro R01–R07 (kịch bản VAIC) + mục đã xác nhận — *đếm lại số cụ thể trên live trước phiên chấm* |
| Kiểm thử | **30 file test**; suite `test_pg.sh` chạy trên Postgres thật (container riêng, guard chống đụng DB demo) — **208 pass** (19/07) |
| Dữ liệu seed | 1 lệnh nạp, idempotent (chạy lại `+0`), reset 1 lệnh có guard |
| Bảo mật đã siết | DB không bind public, secret qua env (không commit), giới hạn độ dài input chống đốt quota, `.gitignore` chặn key/dump |
| Stack | FastAPI + Postgres 16 (pgvector) + Next.js + LLM adapter (Gemini/FPT), Docker Compose, Traefik |

## Xem ở đâu
- Kiến trúc + cách chạy: **README** (repo gốc) — hoàn chỉnh: diagram mermaid, bảng LLM/tất định, API, luồng demo, số đo, setup, pilot, giới hạn
- Test: `backend/tests/`, chạy `backend/scripts/test_pg.sh`
- Hạ tầng: `docker-compose.yml`, `backend/Dockerfile`, `deploy/`

## Câu nói khi pitch
> "Mở link trên điện thoại các anh chị là dùng được ngay — không cần cài gì. Sau lưng là 208 test chạy trên database thật, seed dựng lại bằng một lệnh."

## ⚠️ Còn thiếu
- Bảng kết quả UAT 12 case (chạy sáng 19/07 theo `docs/VAIC/TEST-DEMO.md`) đính vào README làm bằng chứng số.
