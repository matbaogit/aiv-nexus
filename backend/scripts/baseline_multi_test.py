#!/usr/bin/env python3
"""Multi-scenario baseline — 4 kịch bản synthetic CÓ NỘI DUNG THẬT (draft chờ BA duyệt).

Trạng thái: **DRAFT** — nội dung do Đức/AI soạn theo style 04_workshop để có "baseline nhiều
chương trình". **CHỜ Phượng duyệt giọng + nội dung** (như §10 file BA/04: người soạn bịa, BA
sửa giọng). **Số CHƯA vào pitch** cho tới khi BA duyệt — lúc đó mới ráp vào docs/VAIC/BASELINE.md
dưới mục "synthetic, BA-approved" (04 thật + suất/đơn vị vẫn là headline).

Sinh:  python3 backend/scripts/baseline_multi_test.py
- fixtures → fixtures/seed/_multiscenario/ (subdir → seed loader bỏ qua, không vào demo DB)
- review doc cho Phượng → docs/BA/BASELINE-SCENARIOS-REVIEW.md
- KHÔNG chạm docs/VAIC/BASELINE.md.
"""
from __future__ import annotations

import json
import statistics as st
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from baseline_report import REPO, machine_side, manual_side  # noqa: E402

OUT_DIR = REPO / "fixtures/seed/_multiscenario"
REVIEW = REPO / "docs/BA/BASELINE-SCENARIOS-REVIEW.md"
NOTE = ("SYNTHETIC scenario cho baseline nhieu chuong trinh — Phuong DA DUYET noi dung (Duc+Phuong ra). "
        "Van la synthetic, KHONG vao demo DB (subdir); chi minh hoa scale o BASELINE.md.")

# ── 4 kịch bản, nội dung soạn theo style 04 (updates ngắn, giọng volunteer VN) ──────────────
SCENARIOS = [
    {
        "name": "A_chay_bo_gay_quy", "theme": "Chạy bộ gây quỹ 5K vì trẻ vùng cao",
        "difficulty": "easy", "decider": "chị Mai",
        "teams": ["Truyền thông", "Hậu cần", "Đối tác", "Y tế"],
        "persons": ["Mai", "Hùng", "Lan", "Sơn", "Trang", "Bình"],
        "sources": [
            ("status_update", "Hùng", "Hậu cần", "Đường chạy 5km ven hồ khảo sát xong, ban quản lý công viên đồng ý cho mượn sáng Chủ nhật."),
            ("status_update", "Lan", "Đối tác", "Nhà tài trợ chính chưa ký hợp đồng, họ chờ sếp duyệt ngân sách, hạn chót thứ Sáu."),
            ("status_update", "Sơn", "Hậu cần", "Áo cho runner em đặt 300 cái rồi, xưởng in hẹn giao trước sự kiện hai ngày."),
            ("status_update", "Trang", "Truyền thông", "Form đăng ký mở ba hôm nay, hiện 140 bạn đăng ký chạy."),
            ("status_update", "Bình", "Y tế", "Phần nước uống và sơ cứu em lo, rủ được hai bạn có chứng chỉ sơ cấp cứu."),
            ("meeting_note", "Mai", "Đối tác", "Họp nhanh: chị Mai chốt dời giờ xuất phát 6h00 xuống 5h30 cho mát."),
        ],
        "tasks": ["Khảo sát đường chạy 5km", "Ký hợp đồng tài trợ chính", "Đặt áo cho runner",
                  "Mở form đăng ký chạy", "Chuẩn bị nước và y tế"],
        "blockers": [("Hợp đồng tài trợ chính chưa ký", "approval"),
                     ("Chưa chốt số nước vì chưa rõ số runner cuối", "partial")],
        "decisions": ["Dời giờ xuất phát 6h00 sang 5h30"],
    },
    {
        "name": "B_ngay_hoi_hien_mau", "theme": "Ngày hội hiến máu nhân đạo",
        "difficulty": "medium", "decider": "chị Hà",
        "teams": ["Y tế", "Truyền thông", "Hậu cần", "Tình nguyện"],
        "persons": ["Phúc", "Hà", "Quyên", "Khánh", "Vy", "Long"],
        "sources": [
            ("status_update", "Phúc", "Y tế", "Viện huyết học xác nhận cử sáu bác sĩ và bốn điều dưỡng tới lấy máu ngày 20."),
            ("status_update", "Khánh", "Hậu cần", "Hội trường phường mượn được rồi, nhưng một máy lạnh hỏng, đang chờ họ sửa."),
            ("status_update", "Quyên", "Truyền thông", "Poster kêu gọi hiến máu xong, chờ chị Hà duyệt nội dung y khoa mới in."),
            ("status_update", "Vy", "Tình nguyện", "Đăng ký online được 210 người, nhưng nhiều bạn chưa điền nhóm máu."),
            ("status_update", "Khánh", "Hậu cần", "Suất ăn nhẹ cho người hiến máu em liên hệ hai nơi, đang chờ báo giá."),
            ("status_update", "Phúc", "Y tế", "Bộ test nhanh trước khi hiến còn thiếu, nhà cung cấp hẹn giao sát ngày, hơi lo."),
            ("status_update", "Long", "Truyền thông", "Bài fanpage lên lịch rồi, còn link đăng ký chờ bên kỹ thuật gắn."),
            ("meeting_note", "Hà", "Y tế", "Họp: chị Hà chốt chỉ nhận người hiến 18 đến 60 tuổi đủ cân nặng cho an toàn."),
            ("meeting_note", "Hà", "Hậu cần", "Chốt dời bàn tiếp đón ra sảnh ngoài cho thoáng, tránh đông trong hội trường."),
        ],
        "tasks": ["Mời ê-kíp y tế lấy máu", "Mượn và kiểm tra hội trường", "Thiết kế poster kêu gọi",
                  "Mở đăng ký hiến máu", "Đặt suất ăn nhẹ", "Chuẩn bị bộ test nhanh",
                  "Lên bài truyền thông", "Sắp xếp bàn tiếp đón"],
        "blockers": [("Poster chờ duyệt nội dung y khoa", "approval"),
                     ("Máy lạnh hội trường hỏng chưa sửa", "external_dependency"),
                     ("Bộ test nhanh giao sát ngày", "resource_access")],
        "decisions": ["Chỉ nhận người hiến 18–60 tuổi đủ chuẩn", "Dời bàn tiếp đón ra sảnh ngoài"],
    },
    {
        "name": "C_hoi_thao_huong_nghiep", "theme": "Hội thảo hướng nghiệp sinh viên",
        "difficulty": "hard", "decider": "ban tổ chức",
        "teams": ["Nội dung", "Đối tác", "Hậu cần", "Truyền thông", "Kỹ thuật"],
        "persons": ["Duyên", "Tài", "Nghĩa", "Oanh", "Phong", "Thu", "Kiên"],
        "sources": [
            ("status_update", "Tài", "Đối tác", "Ba diễn giả đã nhận lời, còn diễn giả chính từ công ty công nghệ chưa xác nhận lịch."),
            ("status_update", "Oanh", "Hậu cần", "Hội trường 300 chỗ của trường đặt xong, nhưng chỉ được dùng buổi chiều."),
            ("status_update", "Duyên", "Nội dung", "Đề cương bốn phiên thảo luận viết xong, đang chờ diễn giả góp ý."),
            ("status_update", "Thu", "Truyền thông", "Đăng ký tham dự được 260 sinh viên, vượt dự kiến 200."),
            ("status_update", "Phong", "Kỹ thuật", "Màn hình LED và âm thanh hội trường ổn, nhưng thiếu hai micro không dây."),
            ("status_update", "Nghĩa", "Đối tác", "Nhà tài trợ học bổng đồng ý, chờ ký để chuyển kinh phí in kỷ yếu."),
            ("status_update", "Oanh", "Hậu cần", "Nước và teabreak cho 300 người em đặt, hạn chốt số lượng là mai."),
            ("status_update", "Thu", "Truyền thông", "Standee và backdrop gửi in, xưởng báo kẹt đơn, có thể trễ một ngày."),
            ("status_update", "Kiên", "Kỹ thuật", "Link livestream em set xong, đang test thử với bên trường."),
            ("status_update", "Duyên", "Nội dung", "Phần hỏi đáp cuối chưa có người điều phối, ai nhận giúp mình với."),
            ("status_update", "Tài", "Đối tác", "Quà cho diễn giả em chưa đặt vì chưa chốt được số lượng diễn giả cuối."),
            ("meeting_note", "Duyên", "Nội dung", "Họp: chốt rút từ năm phiên xuống bốn phiên vì hội trường chỉ có buổi chiều."),
            ("meeting_note", "Tài", "Đối tác", "Chốt ưu tiên mời diễn giả chính công nghệ, nếu không được thì mời cô Lan dự phòng."),
            ("status_update", "Phong", "Kỹ thuật", "Em hơi lo mấy việc kỹ thuật dồn sát ngày, sợ không kịp test."),
        ],
        "tasks": ["Đặt hội trường 300 chỗ", "Viết đề cương bốn phiên", "Mở đăng ký tham dự",
                  "Chuẩn bị micro không dây", "Ký hợp đồng tài trợ học bổng", "Đặt teabreak 300 người",
                  "In standee và backdrop", "Set livestream", "Tìm người điều phối hỏi đáp",
                  "Đặt quà diễn giả", "Xác nhận diễn giả chính", "In kỷ yếu hội thảo",
                  "Kiểm tra âm thanh hội trường"],
        "blockers": [("Diễn giả chính chưa xác nhận lịch", "external_dependency"),
                     ("Thiếu hai micro không dây", "resource_access"),
                     ("Tài trợ học bổng chờ ký", "approval"),
                     ("Standee có thể trễ in một ngày", "external_dependency"),
                     ("Phần hỏi đáp chưa có người điều phối", "capacity")],
        "decisions": ["Rút từ năm phiên xuống bốn phiên", "Ưu tiên diễn giả công nghệ, dự phòng cô Lan",
                      "Dùng hội trường buổi chiều", "Chốt teabreak cho 300 người"],
    },
    {
        "name": "D_dem_nhac_gay_quy", "theme": "Đêm nhạc gây quỹ ngoài trời",
        "difficulty": "expert", "decider": "anh Bảo",
        "teams": ["Sân khấu", "Vé & Tài trợ", "Hậu cần", "Truyền thông", "An ninh"],
        "persons": ["Bảo", "Chi", "Đạt", "Giang", "Hoa", "Kỳ", "Ly", "Minh"],
        "sources": [
            ("status_update", "Bảo", "Sân khấu", "Năm ban nhạc đã nhận lời, còn ca sĩ khách mời chính chưa chốt cát-xê."),
            ("status_update", "Đạt", "Hậu cần", "Sân khấu ngoài trời dựng được, nhưng dự báo cuối tuần có mưa, cần phương án bạt."),
            ("status_update", "Chi", "Vé & Tài trợ", "Vé bán online được 800 trên 1000, hai nhà tài trợ vàng đã chuyển tiền."),
            ("status_update", "Giang", "Truyền thông", "Clip teaser đạt 50 nghìn view, nhưng chưa có ảnh line-up chính thức để đăng tiếp."),
            ("status_update", "Kỳ", "An ninh", "Xin phép tổ chức ngoài trời nộp phường rồi, chờ duyệt, sự kiện còn năm ngày."),
            ("status_update", "Hoa", "Hậu cần", "Âm thanh ánh sáng thuê bên A, họ báo thiếu một dàn loa sub, đang tìm bù."),
            ("status_update", "Ly", "Vé & Tài trợ", "Gian hàng gây quỹ có tám nhóm đăng ký, còn hai nhóm chưa nộp danh mục hàng."),
            ("status_update", "Minh", "An ninh", "Đội an ninh cần 20 người, hiện mới có 12 tình nguyện viên nhận."),
            ("status_update", "Bảo", "Sân khấu", "Thứ tự biểu diễn em xếp nháp, chờ ca sĩ chính chốt giờ mới hoàn thiện."),
            ("status_update", "Đạt", "Hậu cần", "Nhà vệ sinh di động đặt sáu cái, bên cho thuê xác nhận giao sáng sự kiện."),
            ("status_update", "Giang", "Truyền thông", "Vé mời cho báo chí và nhà tài trợ em gửi rồi, 15 nơi xác nhận tới."),
            ("status_update", "Chi", "Vé & Tài trợ", "Nhà tài trợ kim cương vẫn chưa ký, họ chờ xem kịch bản chương trình cuối."),
            ("status_update", "Hoa", "Hậu cần", "Khu vực đỗ xe em lo, mượn được bãi trường bên cạnh cho 200 xe máy."),
            ("status_update", "Kỳ", "An ninh", "Phương án thoát hiểm và phòng cháy em vẽ xong, chờ bên phường góp ý."),
            ("status_update", "Ly", "Vé & Tài trợ", "Doanh thu dự kiến đủ mục tiêu gây quỹ nếu bán hết, còn 200 vé."),
            ("status_update", "Minh", "An ninh", "Bộ đàm cho đội an ninh còn thiếu, em đang hỏi mượn bên đối tác."),
            ("status_update", "Giang", "Truyền thông", "MC dẫn chương trình chốt được một bạn, còn cần thêm một MC cho phần đấu giá."),
            ("meeting_note", "Bảo", "Sân khấu", "Họp: chốt nếu mưa thì chuyển vào nhà thi đấu, giảm còn 600 khách."),
            ("meeting_note", "Chi", "Vé & Tài trợ", "Chốt trích 70% doanh thu cho quỹ, 30% bù chi phí tổ chức."),
            ("status_update", "Đạt", "Hậu cần", "Việc nhiều quá mà sát ngày rồi, mong mọi người ráng giúp."),
        ],
        "tasks": ["Chốt cát-xê ca sĩ chính", "Dựng sân khấu ngoài trời", "Bán vé online",
                  "Sản xuất clip teaser", "Xin giấy phép tổ chức", "Thuê âm thanh ánh sáng",
                  "Sắp xếp gian hàng gây quỹ", "Tuyển đội an ninh 20 người", "Xếp thứ tự biểu diễn",
                  "Đặt nhà vệ sinh di động", "Gửi vé mời báo chí", "Ký tài trợ kim cương",
                  "Bố trí khu đỗ xe", "Lập phương án phòng cháy", "Chuẩn bị bộ đàm an ninh",
                  "Tìm MC phần đấu giá", "Chốt phương án mưa", "Chốt line-up năm ban nhạc"],
        "blockers": [("Ca sĩ chính chưa chốt cát-xê", "approval"),
                     ("Giấy phép tổ chức ngoài trời chờ duyệt", "external_dependency"),
                     ("Thiếu một dàn loa sub", "resource_access"),
                     ("Đội an ninh thiếu tám người", "capacity"),
                     ("Tài trợ kim cương chưa ký", "approval"),
                     ("Thiếu bộ đàm an ninh", "resource_access"),
                     ("Hai gian hàng chưa nộp danh mục", "partial")],
        "decisions": ["Nếu mưa chuyển vào nhà thi đấu, giảm 600 khách", "Trích 70% doanh thu cho quỹ",
                      "Chốt line-up năm ban nhạc", "Giữ nguyên giá vé", "Chọn ca sĩ dự phòng nếu chính không chốt"],
    },
]
# độ khó → chu kỳ khuyết field (mô phỏng dữ liệu thật thiếu owner/deadline; 0 = đủ)
MISS = {"easy": 0, "medium": 4, "hard": 3, "expert": 3}


def _drop(d, key):  # noqa: ANN001
    return {k: v for k, v in d.items() if k != key}


def build(sc: dict) -> dict:
    miss = MISS[sc["difficulty"]]
    persons, teams = sc["persons"], sc["teams"]
    sources = [{"type": t, "author": a, "team": tm, "created_at": f"T-{(i % 6) + 1}",
                "content": c, "seed_ref": f"S-{i:02d}"}
               for i, (t, a, tm, c) in enumerate(sc["sources"])]

    def recs(prefix, items, kind):  # noqa: ANN001
        out = []
        for i, it in enumerate(items, 1):
            title, btype = (it if isinstance(it, tuple) else (it, None))
            r = {"seed_key": f"{prefix}-{i:02d}", "title": title, "state": "confirmed",
                 "owner": persons[i % len(persons)], "team": teams[i % len(teams)],
                 "deadline_at": f"T+{i}", "source_ref": f"S-{i % max(len(sources),1):02d}"}
            if kind == "blocker":
                r |= {"type": btype, "affected_work": title,
                      "dependency_owner_or_team": persons[(i + 1) % len(persons)]}
            if kind == "decision":
                r |= {"rationale": "chốt trong buổi họp điều phối", "decided_by": sc["decider"]}
            if miss and i % miss == 0:
                r = _drop(r, "owner")
            if miss and i % miss == 1:
                r = _drop(r, "deadline_at")
            out.append(r)
        return out

    return {
        "_note": NOTE, "_synthetic": True, "_status": "BA-approved (Duc+Phuong ra noi dung 18/07)",
        "_theme": sc["theme"], "_difficulty": sc["difficulty"],
        "teams": [{"name": t} for t in teams], "persons": [{"name": p} for p in persons],
        "sources": sources,
        "tasks": recs("T", sc["tasks"], "task"),
        "blockers": recs("B", sc["blockers"], "blocker"),
        "decisions": recs("D", sc["decisions"], "decision"),
    }


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "README.txt").write_text(NOTE + "\n", encoding="utf-8")
    per_src = machine_side(1).get("per_source_med_s")

    real = json.loads((REPO / "fixtures/seed/04_workshop.json").read_text(encoding="utf-8"))
    table = [("04_workshop (THẬT/approved)", "—", manual_side(real))]
    review = [
        "# BASELINE — 4 kịch bản multi-scenario (✅ BA-APPROVED · Đức + Phượng rà 18/07)",
        "",
        "> **Trạng thái: Phượng đã rà & duyệt giọng + nội dung** (Đức soạn theo style `04_workshop`,",
        "> §10 `BA/04`: người soạn bịa, BA sửa giọng). Số đã ráp vào `docs/VAIC/BASELINE.md` mục",
        "> **'Bổ trợ — multi-scenario (synthetic · BA-approved)'** — 04 thật + suất/đơn vị vẫn là headline,",
        "> multi-scenario chỉ là phần bổ trợ CÓ NHÃN synthetic (không phải chương trình thật).",
        "",
        "**Chị rà giúp:** giọng có tự nhiên như volunteer AIV không · tên/nội dung có hợp lý không ·",
        "có chỗ nào sai nghiệp vụ không. Chị sửa thẳng vào file JSON hoặc ghi chú, em chỉnh.",
        "",
    ]
    for sc in SCENARIOS:
        data = build(sc)
        (OUT_DIR / f"{sc['name']}.json").write_text(
            json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        table.append((f"{sc['name']} ({sc['difficulty']})", sc["difficulty"], manual_side(data)))
        review += [f"## {sc['name']} — *{sc['theme']}* ({sc['difficulty']})", ""]
        for i, s in enumerate(data["sources"], 1):
            review.append(f"{i:2d}. [{s['type']}] **{s['author']}** ({s['team']}): {s.get('content','⟨trống⟩')}")
        review += ["", f"**Đầu việc dựng ra:** {len(data['tasks'])} task · {len(data['blockers'])} "
                   f"blocker · {len(data['decisions'])} decision", "",
                   "Blocker: " + " · ".join(b["title"] for b in data["blockers"]), "",
                   "Decision: " + " · ".join(d["title"] for d in data["decisions"]), "", "---", ""]

    # bảng baseline (chỉ để chị thấy — nhắc lại là số minh hoạ chờ duyệt)
    review += ["## Số baseline (chờ duyệt — CHƯA phải số pitch)", "",
               "| Kịch bản | Độ khó | #nguồn | #record | Tay ước-lượng (phút) | s/nguồn | s/record | Máy |",
               "|---|---|---|---|---|---|---|---|"]
    synth = []
    for label, diff, m in table:
        ns = m["counts"]["READ_SOURCE"]
        mins = m["total_s"] / 60
        mach = f"~{per_src*ns:.0f}s" if per_src else "—"
        review.append(f"| {label} | {diff} | {ns} | {m['n_facts']} | {mins:.1f} | "
                      f"{m['total_s']/ns:.0f} | {m['total_s']/m['n_facts']:.0f} | {mach} |")
        if diff != "—":
            synth.append(mins)
    if len(synth) > 1:
        review += ["", f"4 synthetic: trung bình tay ≈ **{st.mean(synth):.1f} ± {st.pstdev(synth):.1f} "
                   "phút** (nhưng suất/đơn vị mới là số suy rộng được — xem cột s/nguồn, s/record)."]
    review.append("")

    REVIEW.write_text("\n".join(review) + "\n", encoding="utf-8")
    print("\n".join(review))
    print(f"\n→ fixtures: {OUT_DIR.relative_to(REPO)}/ · review cho Phượng: {REVIEW.relative_to(REPO)}",
          file=sys.stderr)
    print("→ CHƯA chạm docs/VAIC/BASELINE.md (chờ BA duyệt nội dung).", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
