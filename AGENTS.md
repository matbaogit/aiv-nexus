# AGENTS.md — cho codex / agy / mọi coding agent khác

Toàn bộ rule làm việc của repo này nằm trong **`CLAUDE.md`** — đọc file đó trước khi sửa bất cứ gì (phân vùng owner, luật commit, luật sửa `.claude/skills/`, scope CR-011).

Ba điều tối thiểu nếu không đọc gì khác:
1. Chỉ sửa trong phân vùng của người đang dùng bạn (bảng trong CLAUDE.md); cấm `git add -A`.
2. Đụng `.claude/skills/` → giữ đủ 8 heading + `version:` = pack_version, chạy `python tools/validate_skill_pack.py` phải ra `errors=0` trước khi dừng.
3. Scope hiện hành: `docs/VAIC/MVP.md` + DoD trong `docs/TASKS/00_OVERVIEW.md` (CR-011). Không build theo docs cũ đã có banner deprecated.
