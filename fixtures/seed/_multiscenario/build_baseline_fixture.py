# Converter: 4 draft A/B/C/D (_multiscenario) -> 05_multiscenario_baseline.json nạp được
# qua app.seed (cấu trúc BA/04). Chạy lại được khi Phượng sửa draft:
#   python3 build_baseline_fixture.py
#
# Chuẩn hóa (lý do từng mục ghi ở _note file output):
#  1. Prefix namespace A-/B-/C-/D- cho seed_key + seed_ref/source_ref — tránh ĐÈ T-01/B-01
#     bản 04 (để dành demo sống) và va nhau giữa 4 kịch bản.
#  2. REMAP source_ref theo NGỮ NGHĨA — draft gán máy móc tuần tự, phần lớn trỏ sai nguồn
#     (vd B: blocker "máy lạnh" ↔ "poster" hoán vị). Evidence trỏ sai nguồn = vi phạm luật
#     evidence dự án → bảng map tay dưới đây, Phượng duyệt lại theo cột "Sinh ra" của mình.
#  3. Bổ sung field bắt buộc: task.status (suy từ nội dung nguồn), confirmed_at/by (CHECK
#     coherent), source_quote (= nguyên văn content nguồn — thỏa gate quote ⊆ source),
#     task.last_update_at = ngày nguồn nói về nó (R04 tự nhiên), decision.decided_at = ngày nguồn.
#  4. affected_work = TÊN VIỆC bị chặn (R02 đếm theo ";") thay vì câu mô tả; thêm suggested_action.
#  5. Strip field model không có (blocker.owner/team, decision.deadline_at/owner/team).
#  6. Đổi từ tránh phá acceptance (chờ Phượng duyệt): A "ngân sách"→"kinh phí" (bảo vệ Q7
#     refusal); B "poster"→"áp phích" + "Hà"→"Hạnh" (bảo vệ Q3 "Ai phụ trách poster?" → Hà
#     là nhân vật đinh của demo chính, không để trùng người/vật kịch bản khác).
import json
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE / "05_multiscenario_baseline.json"

TASK_COLS = {"seed_key", "title", "status", "owner", "team", "deadline_text", "deadline_at",
             "source_quote", "source_ref", "state", "confirmed_at", "confirmed_by", "last_update_at"}
BLOCKER_COLS = {"seed_key", "title", "type", "affected_work", "dependency_owner_or_team",
                "deadline_text", "deadline_at", "suggested_action", "source_quote", "source_ref",
                "state", "confirmed_at", "confirmed_by"}
DECISION_COLS = {"seed_key", "title", "rationale", "decided_by", "decided_at",
                 "source_quote", "source_ref", "state", "confirmed_at", "confirmed_by"}

# ── bảng chuẩn hóa từng kịch bản ──────────────────────────────────────────────
CFG = {
    "A": dict(
        file="A_chay_bo_gay_quy.json",
        event="Chạy bộ 5K",          # schema không có cột chương trình (freeze) → tên sự kiện
        swaps=[("ngân sách", "kinh phí")],  # prefix vào title fact — hiện ở card/search/notification
        ref={"T-01": "S-00", "T-02": "S-01", "T-03": "S-02", "T-04": "S-03", "T-05": "S-04",
             "B-01": "S-01", "B-02": "S-04", "D-01": "S-05"},
        status={"T-01": "done", "T-02": "blocked", "T-03": "in_progress", "T-04": "done",
                "T-05": "blocked"},
        affected={"B-01": "Ký hợp đồng tài trợ chính", "B-02": "Chuẩn bị nước và y tế"},
        suggested={"B-01": "Lan nhắc nhà tài trợ chốt duyệt trước hạn thứ Sáu",
                   "B-02": "Chốt số runner cuối từ form đăng ký để Bình đặt nước"},
    ),
    "B": dict(
        file="B_ngay_hoi_hien_mau.json",
        event="Ngày hội hiến máu",
        swaps=[("Poster", "Áp phích"), ("poster", "áp phích"),
               ("chị Hà", "chị Hạnh"), ("Hà", "Hạnh")],
        ref={"T-01": "S-00", "T-02": "S-01", "T-03": "S-02", "T-04": "S-03", "T-05": "S-04",
             "T-06": "S-05", "T-07": "S-06", "T-08": "S-08",
             "B-01": "S-02", "B-02": "S-01", "B-03": "S-05",
             "D-01": "S-07", "D-02": "S-08"},
        status={"T-01": "done", "T-02": "blocked", "T-03": "blocked", "T-04": "in_progress",
                "T-05": "in_progress", "T-06": "blocked", "T-07": "in_progress", "T-08": "todo"},
        affected={"B-01": "Thiết kế áp phích kêu gọi", "B-02": "Mượn và kiểm tra hội trường",
                  "B-03": "Chuẩn bị bộ test nhanh"},
        suggested={"B-01": "Nhắc chị Hạnh duyệt nội dung y khoa để kịp in",
                   "B-02": "Bám phường xác nhận lịch sửa máy lạnh",
                   "B-03": "Chốt ngày giao với nhà cung cấp, tìm nguồn dự phòng"},
    ),
    "C": dict(
        file="C_hoi_thao_huong_nghiep.json",
        event="Hội thảo hướng nghiệp",
        swaps=[],
        ref={"T-01": "S-01", "T-02": "S-02", "T-03": "S-03", "T-04": "S-04", "T-05": "S-05",
             "T-06": "S-06", "T-07": "S-07", "T-08": "S-08", "T-09": "S-09", "T-10": "S-10",
             "T-11": "S-00", "T-12": "S-05", "T-13": "S-04",
             "B-01": "S-00", "B-02": "S-04", "B-03": "S-05", "B-04": "S-07", "B-05": "S-09",
             "D-01": "S-11", "D-02": "S-12", "D-03": "S-01", "D-04": "S-06"},
        status={"T-01": "done", "T-02": "in_progress", "T-03": "done", "T-04": "blocked",
                "T-05": "blocked", "T-06": "in_progress", "T-07": "blocked", "T-08": "in_progress",
                "T-09": "blocked", "T-10": "todo", "T-11": "blocked", "T-12": "todo",
                "T-13": "in_progress"},
        affected={"B-01": "Xác nhận diễn giả chính", "B-02": "Chuẩn bị micro không dây",
                  "B-03": "Ký hợp đồng tài trợ học bổng", "B-04": "In standee và backdrop",
                  "B-05": "Tìm người điều phối hỏi đáp"},
        suggested={"B-01": "Chốt hạn phản hồi với diễn giả chính, trễ thì kích hoạt phương án cô Lan",
                   "B-02": "Mượn micro từ phòng thiết bị trường hoặc thuê ngoài",
                   "B-03": "Hẹn lịch ký cụ thể với nhà tài trợ học bổng",
                   "B-04": "Xác nhận lại tiến độ với xưởng in, chuẩn bị phương án in gấp",
                   "B-05": "Mời Duyên hoặc MC khách điều phối phần hỏi đáp"},
    ),
    "D": dict(
        file="D_dem_nhac_gay_quy.json",
        event="Đêm nhạc gây quỹ",
        swaps=[],
        ref={"T-01": "S-00", "T-02": "S-01", "T-03": "S-02", "T-04": "S-03", "T-05": "S-04",
             "T-06": "S-05", "T-07": "S-06", "T-08": "S-07", "T-09": "S-08", "T-10": "S-09",
             "T-11": "S-10", "T-12": "S-11", "T-13": "S-12", "T-14": "S-13", "T-15": "S-15",
             "T-16": "S-16", "T-17": "S-17", "T-18": "S-00",
             "B-01": "S-00", "B-02": "S-04", "B-03": "S-05", "B-04": "S-07", "B-05": "S-11",
             "B-06": "S-15", "B-07": "S-06",
             "D-01": "S-17", "D-02": "S-18", "D-03": "S-00", "D-04": None, "D-05": None},
        status={"T-01": "blocked", "T-02": "in_progress", "T-03": "in_progress", "T-04": "done",
                "T-05": "blocked", "T-06": "blocked", "T-07": "blocked", "T-08": "blocked",
                "T-09": "in_progress", "T-10": "in_progress", "T-11": "done", "T-12": "blocked",
                "T-13": "done", "T-14": "in_progress", "T-15": "blocked", "T-16": "in_progress",
                "T-17": "done", "T-18": "done"},
        affected={"B-01": "Chốt cát-xê ca sĩ chính", "B-02": "Xin giấy phép tổ chức",
                  "B-03": "Thuê âm thanh ánh sáng", "B-04": "Tuyển đội an ninh 20 người",
                  "B-05": "Ký tài trợ kim cương", "B-06": "Chuẩn bị bộ đàm an ninh",
                  "B-07": "Sắp xếp gian hàng gây quỹ"},
        suggested={"B-01": "Chốt mức cát-xê trần, hẹn trả lời trong 24h, sẵn ca sĩ dự phòng",
                   "B-02": "Cử người lên phường hỏi trực tiếp tiến độ duyệt",
                   "B-03": "Yêu cầu bên cho thuê xác nhận nguồn loa sub bù trước 2 ngày",
                   "B-04": "Đăng tin tuyển thêm 8 tình nguyện viên an ninh",
                   "B-05": "Gửi kịch bản chương trình cuối cho nhà tài trợ kim cương",
                   "B-06": "Mượn bộ đàm từ đối tác, xác nhận số lượng trong hôm nay",
                   "B-07": "Nhắc hai nhóm nộp danh mục hàng trước hạn"},
    ),
}


def _swap(text, swaps):
    for old, new in swaps:
        text = text.replace(old, new)
    return text


def convert():
    out = {
        "_note": "SINH TỰ ĐỘNG từ 4 draft A/B/C/D bởi build_baseline_fixture.py — SỬA DRAFT "
                 "RỒI CHẠY LẠI SCRIPT, đừng sửa tay file này. Chuẩn BA/04: offset T±n, "
                 "seed_key/seed_ref prefix theo kịch bản (không đè namespace bản 04), "
                 "source_ref đã REMAP theo ngữ nghĩa (draft gán tuần tự sai nguồn).",
        "_status": "DRAFT — CHỜ PHƯỢNG DUYỆT (README gốc). Chưa vào demo DB, chưa vào pitch.",
        "_changes_cho_phuong_duyet": [
            "A: 'ngân sách' → 'kinh phí' (S-01) — bảo vệ câu refusal Q7 'Ngân sách workshop bao nhiêu?'",
            "B: 'poster' → 'áp phích' + 'Hà' → 'Hạnh' — bảo vệ Q3 'Ai phụ trách poster?' (Hà + poster "
            "là nhân vật/vật đinh của demo chính, không để kịch bản khác trùng)",
            "source_ref remap toàn bộ theo ngữ nghĩa — đối chiếu bảng trong build_baseline_fixture.py",
            "status/affected_work/suggested_action do Lâm suy từ nội dung nguồn — Phượng rà lại",
        ],
        "_load_khi_nao": "CHỈ nạp sau khi Phượng duyệt VÀ sau acceptance/UAT/demo (thêm data làm "
                         "lệch count UAT-03 + thêm card Pulse + thêm evidence vào search). "
                         "Lệnh nạp: xem README.txt cùng thư mục.",
        "teams": [], "persons": [], "sources": [],
        "tasks": [], "blockers": [], "decisions": [],
    }
    seen_team, seen_person = set(), set()

    for prefix, cfg in CFG.items():
        d = json.loads((_swap((HERE / cfg["file"]).read_text(encoding="utf-8"), cfg["swaps"])))
        src_by_ref = {}

        for t in d.get("teams", []):
            if t["name"] not in seen_team:
                seen_team.add(t["name"])
                out["teams"].append({"name": t["name"]})
        for p in d.get("persons", []):
            if p["name"] not in seen_person:
                seen_person.add(p["name"])
                out["persons"].append({"name": p["name"]})

        for s in d.get("sources", []):
            ref = s.pop("seed_ref")
            src_by_ref[ref] = s
            s = dict(s)
            s["seed_ref"] = f"{prefix}-{ref}"
            out["sources"].append(s)

        def base_fact(row, allowed):
            row = dict(row)
            sk = row["seed_key"]
            new_ref = cfg["ref"].get(sk, "__KEEP__")
            if new_ref == "__KEEP__":
                raise SystemExit(f"{prefix}-{sk}: chưa có trong bảng ref map — bổ sung CFG")
            row["seed_key"] = f"{prefix}-{sk}"
            row["confirmed_at"] = "T-7"
            row["confirmed_by"] = "seed"
            if new_ref is None:
                row.pop("source_ref", None)
                row["source_quote"] = "(seed trực tiếp — baseline đa kịch bản, không có nguồn khớp)"
                src = None
            else:
                row["source_ref"] = f"{prefix}-{new_ref}"
                src = src_by_ref[new_ref]
                row["source_quote"] = src["content"]
            return {k: v for k, v in row.items() if k in allowed}, src, sk

        # Tên sự kiện: schema KHÔNG có cột chương trình (freeze 18/07) → prefix "[Sự kiện]"
        # vào title fact — tự hiện ở card Pulse / notification / search / kho. Nguồn (content)
        # GIỮ NGUYÊN lời người viết. affected_work prefix theo cho khớp title task (vector link).
        ev = f"[{cfg['event']}] "

        for t in d.get("tasks", []):
            row, src, sk = base_fact(t, TASK_COLS)
            row["title"] = ev + row["title"]
            row["status"] = cfg["status"][sk]
            if src:
                row["last_update_at"] = src["created_at"]   # R04 đếm theo lần nguồn nói về nó
            out["tasks"].append(row)

        for b in d.get("blockers", []):
            row, src, sk = base_fact(b, BLOCKER_COLS)
            row["title"] = ev + row["title"]
            row["affected_work"] = ev + cfg["affected"][sk]  # TÊN VIỆC bị chặn, khớp title đã prefix
            row["suggested_action"] = cfg["suggested"][sk]
            out["blockers"].append(row)

        for dec in d.get("decisions", []):
            row, src, sk = base_fact(dec, DECISION_COLS)
            row["title"] = ev + row["title"]
            if src:
                row["decided_at"] = src["created_at"]
            out["decisions"].append(row)

    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK → {OUT.name}: " + " · ".join(
        f"{len(out[k])} {k}" for k in ("sources", "tasks", "blockers", "decisions", "persons", "teams")))
    _write_retrofit_sql(out)


def _write_retrofit_sql(out: dict) -> None:
    """update_event_titles.sql — cho DB ĐÃ nạp bản cũ (loader idempotent theo seed_key
    KHÔNG update record tồn tại). Chỉ đụng seed_key A-/B-/C-/D-, không đụng bản 04.
    File .sql nằm trong gitignore (*.sql) — tái sinh bằng chính script này."""
    esc = lambda s: s.replace("'", "''")  # noqa: E731
    lines = ["-- Sinh bởi build_baseline_fixture.py — cập nhật [Tên sự kiện] cho data đã nạp.",
             "BEGIN;"]
    for r in out["tasks"]:
        lines.append(f"UPDATE tasks SET title='{esc(r['title'])}' WHERE seed_key='{r['seed_key']}';")
    for r in out["blockers"]:
        lines.append(f"UPDATE blockers SET title='{esc(r['title'])}', "
                     f"affected_work='{esc(r['affected_work'])}' WHERE seed_key='{r['seed_key']}';")
    for r in out["decisions"]:
        lines.append(f"UPDATE decisions SET title='{esc(r['title'])}' WHERE seed_key='{r['seed_key']}';")
    lines.append("COMMIT;")
    sql = HERE / "update_event_titles.sql"
    sql.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"OK → {sql.name} ({len(lines) - 3} UPDATE)")


if __name__ == "__main__":
    convert()
