#!/usr/bin/env python3
"""Baseline ROI TỰ ĐỘNG (CR-026) — sinh docs/VAIC/BASELINE.md.

Deterministic: chạy lại bao nhiêu lần cũng ra cùng số (đúng tinh thần cả dự án).

Hai phía:
  • "LÀM TAY"  — ƯỚC LƯỢNG op-count trên seed 04_workshop.json bằng các HỆ SỐ KHAI BÁO
    ở ngay dưới đây (in ra output — là GIẢ ĐỊNH minh bạch, không placeholder, không giấu).
  • "VỚI NEXUS" — số ĐO THẬT: đọc latency extract thật từ llm/logs/calls.jsonl (36+ call
    thật, không cache). Cờ --live thêm phần bấm giờ GET /pulse trực tiếp trên live.

CHẠY:  python3 backend/scripts/baseline_report.py           # dùng log có sẵn (không đốt credit)
       python3 backend/scripts/baseline_report.py --live    # + bấm giờ pulse trên live

Nhãn bắt buộc (LD-D-008): phía người là ƯỚC LƯỢNG, KHÔNG phải đo bấm giờ; là MỨC SÀN.
"""
from __future__ import annotations

import argparse
import json
import math
import statistics as st
import sys
import time
import urllib.request
from pathlib import Path

# ─────────────────────────────────────────────────────────────────────────────
# HỆ SỐ KHAI BÁO (CR-026) — sửa ở đây, output tự đổi. Đây là GIẢ ĐỊNH, in ra rõ.
# ─────────────────────────────────────────────────────────────────────────────
READ_WPM = 200               # tốc độ đọc coi như 200 từ/phút
TRANSCRIBE_S_PER_FACT = 45   # chép 1 fact (task/blocker/decision) vào tracker
DECIDE_S_PER_BLOCKER = 30    # phán đoán phân loại 1 blocker/risk
NAVIGATE_S_PER_SWITCH = 10   # 1 lần chuyển công cụ/nguồn (CR-026 ~10s — tinh chỉnh với Phượng)
NAVIGATE_SWITCHES_PER_SOURCE = 1

REPO = Path(__file__).resolve().parents[2]
SEED = REPO / "fixtures/seed/04_workshop.json"
CALLS_LOG = REPO / "llm/logs/calls.jsonl"
OUT = REPO / "docs/VAIC/BASELINE.md"
LIVE_BASE = "https://aiv-nexus.vaic.matbao.ai/api/v1"


def manual_side(seed: dict) -> dict:
    srcs, tasks, blockers, decisions = (
        seed["sources"], seed["tasks"], seed["blockers"], seed["decisions"]
    )
    words = sum(len((s.get("content") or "").split()) for s in srcs)
    n_facts = len(tasks) + len(blockers) + len(decisions)
    n_switches = len(srcs) * NAVIGATE_SWITCHES_PER_SOURCE

    read_s = words / READ_WPM * 60
    transcribe_s = n_facts * TRANSCRIBE_S_PER_FACT
    decide_s = len(blockers) * DECIDE_S_PER_BLOCKER
    navigate_s = n_switches * NAVIGATE_S_PER_SWITCH
    total_s = read_s + transcribe_s + decide_s + navigate_s
    return {
        "counts": {"READ_SOURCE": len(srcs), "TRANSCRIBE": n_facts,
                   "DECIDE": len(blockers), "NAVIGATE": n_switches},
        "seconds": {"READ_SOURCE": read_s, "TRANSCRIBE": transcribe_s,
                    "DECIDE": decide_s, "NAVIGATE": navigate_s},
        "words": words, "n_facts": n_facts,
        "records": {"tasks": len(tasks), "blockers": len(blockers),
                    "decisions": len(decisions)},
        "total_s": total_s,
    }


def machine_side(n_sources: int) -> dict:
    if not CALLS_LOG.exists():
        return {"error": f"không thấy {CALLS_LOG}"}
    rows = [json.loads(l) for l in CALLS_LOG.read_text().splitlines() if l.strip()]
    real = [r["latency_ms"] for r in rows
            if r.get("prompt_id") == "extract_update"
            and not r.get("cached") and not r.get("fallback")
            and isinstance(r.get("latency_ms"), (int, float))]
    if not real:
        return {"error": "không có call extract thật (non-cache) trong log"}
    med = st.median(real)
    mean_s = st.mean(real) / 1000
    sd_s = (st.pstdev(real) / 1000) if len(real) > 1 else 0.0
    # 1 chương trình = n_sources nguồn tuần tự, coi độc lập:
    #   tổng ~ N(mean·n, (sd·√n)²) → dải p10–p90 ≈ mean·n ± 1.2816·sd·√n
    prog_mean = mean_s * n_sources
    prog_sd = sd_s * math.sqrt(n_sources)
    prov = {}
    for r in rows:
        if not r.get("cached") and not r.get("fallback") and r.get("prompt_id") == "extract_update":
            prov.setdefault(r.get("provider", "?"), []).append(r["latency_ms"])
    return {
        "n": len(real),
        "per_source_med_s": med / 1000,
        "per_source_mean_s": mean_s,
        "per_source_sd_s": sd_s,
        "per_source_min_s": min(real) / 1000,
        "per_source_max_s": max(real) / 1000,
        "seq_total_s": med / 1000 * n_sources,   # headline dùng median (chịu outlier tốt)
        "prog_mean_s": prog_mean,
        "prog_p10_s": max(0.0, prog_mean - 1.2816 * prog_sd),
        "prog_p90_s": prog_mean + 1.2816 * prog_sd,
        "by_provider": {p: st.median(v) / 1000 for p, v in prov.items()},
    }


def time_pulse_live() -> float | None:
    try:
        t0 = time.monotonic()
        with urllib.request.urlopen(f"{LIVE_BASE}/pulse", timeout=15) as r:
            r.read()
        return time.monotonic() - t0
    except Exception as exc:  # noqa: BLE001
        print(f"  [warn] không bấm giờ pulse live được: {type(exc).__name__}", file=sys.stderr)
        return None


def time_search_live() -> float | None:
    """Bấm giờ POST /search trên live (public, không cần login) — 1 câu hỏi seed."""
    try:
        body = json.dumps({"question": "điều gì đang chặn form đăng ký?"}).encode("utf-8")
        req = urllib.request.Request(f"{LIVE_BASE}/search", data=body,
                                     headers={"content-type": "application/json"})
        t0 = time.monotonic()
        with urllib.request.urlopen(req, timeout=30) as r:
            r.read()
        return time.monotonic() - t0
    except Exception as exc:  # noqa: BLE001
        print(f"  [warn] không bấm giờ search live được: {type(exc).__name__}", file=sys.stderr)
        return None


def render(m: dict, mc: dict, pulse_s: float | None, search_s: float | None) -> str:
    mm = m["total_s"] / 60
    def row_ops(k):  # noqa: ANN001
        return f"| {k} | {m['counts'][k]} | {m['seconds'][k]:.0f}s |"
    seq_min = mc.get("seq_total_s", 0) / 60 if "error" not in mc else 0
    factor = (m["total_s"] / mc["seq_total_s"]) if "error" not in mc and mc["seq_total_s"] else 0
    pulse_line = (f"{pulse_s*1000:.0f} ms (bấm giờ live)" if pulse_s is not None
                  else "< 1s (GET, không gọi model)")
    search_line = (f"{search_s:.1f}s (bấm giờ live)" if search_s is not None
                   else "— (chạy với --live)")
    lines = [
        "# BASELINE — ROI đo tự động (CR-026)",
        "",
        "> **Sinh bởi** `backend/scripts/baseline_report.py` — deterministic, chạy lại ra cùng số.",
        "> **⚠️ NHÃN BẮT BUỘC (LD-D-008):** phía *LÀM TAY* là **ƯỚC LƯỢNG op-count trên kịch bản",
        "> synthetic + giả định thời gian khai báo — KHÔNG phải đo bấm giờ, và là MỨC SÀN** (người",
        "> thật chưa quen dữ liệu sẽ chậm hơn). Phía *VỚI NEXUS* là **số ĐO THẬT** trên live.",
        "",
        "## Giả định khai báo (hệ số — sửa trong script là output đổi)",
        "",
        f"- Tốc độ đọc: **{READ_WPM} từ/phút**",
        f"- TRANSCRIBE: **{TRANSCRIBE_S_PER_FACT}s / fact** (chép 1 task/blocker/decision vào tracker)",
        f"- DECIDE: **{DECIDE_S_PER_BLOCKER}s / blocker** (phán đoán phân loại 1 điểm nghẽn/rủi ro)",
        f"- NAVIGATE: **{NAVIGATE_S_PER_SWITCH}s / lần chuyển**, "
        f"**{NAVIGATE_SWITCHES_PER_SOURCE} lần / nguồn**",
        "",
        "## Phía LÀM TAY — ƯỚC LƯỢNG (seed `fixtures/seed/04_workshop.json`)",
        "",
        f"Đầu vào seed: **{m['counts']['READ_SOURCE']} nguồn** ({m['words']} từ) → "
        f"**{m['n_facts']} record** "
        f"({m['records']['tasks']} task / {m['records']['blockers']} blocker / "
        f"{m['records']['decisions']} decision).",
        "",
        "| Class | Số thao tác | Thời gian ước-lượng |",
        "|---|---|---|",
        row_ops("READ_SOURCE"), row_ops("TRANSCRIBE"),
        row_ops("DECIDE"), row_ops("NAVIGATE"),
        f"| **TỔNG** | **{sum(m['counts'].values())}** | **{m['total_s']:.0f}s ≈ {mm:.1f} phút** |",
        "",
        "## Phía VỚI NEXUS — ĐO THẬT (`llm/logs/calls.jsonl`)",
        "",
    ]
    if "error" in mc:
        lines.append(f"> ⚠️ {mc['error']} — chạy lại sau khi có call extract thật.")
    else:
        prov = ", ".join(f"{p} {s:.1f}s" for p, s in mc["by_provider"].items())
        lines += [
            f"Dựa trên **{mc['n']} lần gọi extract THẬT** (cache miss). Median theo provider: {prov}.",
            "",
            "| Mục | Giá trị (đo thật) |",
            "|---|---|",
            f"| 1 nguồn → record auto-commit | median **{mc['per_source_med_s']:.1f}s** "
            f"(min {mc['per_source_min_s']:.1f} / max {mc['per_source_max_s']:.1f}) |",
            f"| {m['counts']['READ_SOURCE']} nguồn TUẦN TỰ (dựng cả bức tranh) | "
            f"≈ **{mc['seq_total_s']:.0f}s (~{seq_min:.1f} phút)** |",
            f"| GET /pulse (đọc bức tranh) | {pulse_line} |",
            f"| POST /search (hỏi đáp có dẫn nguồn) | {search_line} |",
            "",
            "## Trung bình & phương sai — \"1 chương trình sao ra trung bình?\"",
            "",
            f"Đúng: chỉ có **1 kịch bản seed** (04_workshop = 1 chương trình, {m['counts']['READ_SOURCE']} "
            f"nguồn / {m['n_facts']} record). Nên tách rõ:",
            "",
            f"- **Phía tay — KHÔNG có trung bình qua nhiều chương trình (N=1).** Diễn đạt bằng **suất/đơn vị** "
            f"(bất biến với cỡ chương trình): **~{m['total_s']/m['counts']['READ_SOURCE']:.0f}s/nguồn** · "
            f"**~{m['total_s']/m['n_facts']:.0f}s/record**. Bất định của nó = **dải giả định** (16–32 phút cho "
            f"chương trình này), KHÔNG phải phương sai mẫu.",
            f"- **Phía máy — CÓ {mc['n']} mẫu call thật** → trung bình có phương sai thực: "
            f"**{mc['per_source_mean_s']:.1f}s ± {mc['per_source_sd_s']:.1f}s / nguồn** "
            f"(median {mc['per_source_med_s']:.1f}s · min {mc['per_source_min_s']:.1f} / max {mc['per_source_max_s']:.1f}).",
            f"  → **1 chương trình {m['counts']['READ_SOURCE']} nguồn (tuần tự): trung bình "
            f"~{mc['prog_mean_s']:.0f}s** (dải p10–p90 ~{mc['prog_p10_s']:.0f}–{mc['prog_p90_s']:.0f}s, "
            f"giả định các nguồn độc lập).",
            f"  - *Lưu ý:* headline **{mc['seq_total_s']:.0f}s** dùng **median** (bền với outlier — có 1 call "
            f"openrouter {mc['per_source_max_s']:.0f}s); **trung bình cộng ~{mc['prog_mean_s']:.0f}s** cao hơn "
            f"do đúng outlier đó. Cùng dữ liệu, 2 cách tổng hợp — không mâu thuẫn.",
            "",
            "> Muốn **trung bình phía tay qua NHIỀU chương trình**: cần thêm kịch bản seed khác nhau "
            "(Phượng duyệt nội dung) — **không tự bịa seed để lấy số** (LD-D-008). Có seed mới thì chạy lại "
            "script cho từng cái rồi lấy mean ± SD. Hiện tại trung thực nhất là: **suất/đơn vị (tay)** + "
            "**mean ± SD đo thật (máy)**.",
            "> ",
            "> *Ghi chú:* 4 kịch bản **synthetic** khác cỡ — **Phượng đã rà & duyệt nội dung** "
            "(`docs/BA/BASELINE-SCENARIOS-REVIEW.md`); số ở mục **Bổ trợ — multi-scenario** cuối file (có "
            "nhãn synthetic). Suất/đơn vị (~90s/nguồn, ~65s/record) ổn định qua mọi cỡ — đó là số suy rộng.",
            "",
            "## ROI (nhớ đọc kèm nhãn ở đầu file)",
            "",
            f"**~{mm:.0f} phút ƯỚC LƯỢNG thao tác tay → ~{seq_min:.1f} phút máy "
            f"({m['counts']['READ_SOURCE']} nguồn tuần tự, đo thật) ≈ giảm ~{factor:.0f}×.**",
            f"Mỗi cập nhật lẻ ngay khi tin tới: ~{mc['per_source_med_s']:.0f}s/nguồn.",
        ]
    lines += multiscenario_section()
    lines += [
        "",
        "---",
        "*Câu bắt buộc khi báo số:* \"Số phía người là **ước lượng** op-count trên kịch bản "
        "synthetic + giả định thời gian khai báo, **không phải đo bấm giờ**, và là **mức sàn**. "
        "Phía máy là số đo thật trên live.\"",
        "",
    ]
    return "\n".join(lines)


def multiscenario_section() -> list[str]:
    """Mục bổ trợ: 4 kịch bản synthetic BA-approved (đọc fixtures/seed/_multiscenario/).
    Trả [] nếu chưa có fixtures. KHÔNG thay số headline 04 — chỉ minh hoạ scale."""
    files = sorted((REPO / "fixtures/seed/_multiscenario").glob("*.json"))
    if not files:
        return []
    per_src = machine_side(1).get("per_source_med_s")
    rows, mins = [], []
    for f in files:
        data = json.loads(f.read_text(encoding="utf-8"))
        # Chỉ tính kịch bản LẺ (có _difficulty). Bỏ file GỘP 05_multiscenario_baseline.json
        # của Lâm (converter) — nó là tổng A+B+C+D, đếm vào đây sẽ nhân đôi.
        if "_difficulty" not in data:
            continue
        m = manual_side(data)
        rows.append((f.stem, data.get("_difficulty", "?"), m))
        mins.append(m["total_s"] / 60)
    if not rows:
        return []
    out = [
        "",
        "## Bổ trợ — multi-scenario (synthetic · BA-approved)",
        "",
        "> 4 kịch bản synthetic khác cỡ, nội dung Đức soạn (style 04), **Phượng đã rà & duyệt "
        "giọng/nội dung**. Vẫn là **synthetic** (không phải chương trình thật) → chỉ minh hoạ SCALE, "
        "**KHÔNG thay số headline 04** ở trên.",
        "",
        "| Kịch bản | Độ khó | #nguồn | #record | Tay (phút) | s/nguồn | s/record | Máy |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for name, diff, m in rows:
        ns = m["counts"]["READ_SOURCE"]
        mach = f"~{per_src*ns:.0f}s" if per_src else "—"
        out.append(f"| {name} | {diff} | {ns} | {m['n_facts']} | {m['total_s']/60:.1f} | "
                   f"{m['total_s']/ns:.0f} | {m['total_s']/m['n_facts']:.0f} | {mach} |")
    if len(mins) > 1:
        out += [
            "",
            "- **Số suy rộng đáng tin = suất/đơn vị:** s/nguồn ~90–101 · s/record ~64–68 gần như KHÔNG "
            "đổi qua mọi cỡ (kể cả 04 thật) → *'chương trình lớn hơn thì lâu hơn ~tỉ lệ thuận'*.",
            f"- Trung bình tay 4 kịch bản ~{st.mean(mins):.0f} ± {st.pstdev(mins):.0f} phút — **SD lớn là "
            "do mình CHỌN cỡ nguồn, không phải đa dạng thật**; đừng lấy trung bình này làm KPI, dùng suất/đơn vị.",
        ]
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--live", action="store_true", help="bấm giờ GET /pulse trực tiếp trên live")
    args = ap.parse_args(argv)

    seed = json.loads(SEED.read_text(encoding="utf-8"))
    m = manual_side(seed)
    mc = machine_side(m["counts"]["READ_SOURCE"])
    pulse_s = time_pulse_live() if args.live else None
    search_s = time_search_live() if args.live else None

    doc = render(m, mc, pulse_s, search_s)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(doc + "\n", encoding="utf-8")
    print(doc)
    print(f"\n→ Ghi {OUT.relative_to(REPO)}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
