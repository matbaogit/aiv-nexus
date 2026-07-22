"""Gate end-to-end với ScriptedDriver — 100% offline, không mock nào trỏ httpx thật.

Console/report của gate chỉ chứa mã ca + nhãn — test cũng soi luật held-out đó.
"""

import json
from pathlib import Path

from eval.gate import main

DATA_DIR = Path(__file__).resolve().parent / "data"
PASS_SCENARIO = DATA_DIR / "scenario_pass.json"
FAIL_SCENARIO = DATA_DIR / "scenario_fail_wrong_type.json"


def run_gate(scenario: Path, out_dir: Path) -> int:
    return main(["--driver", "scripted", "--script", str(scenario), "--out-dir", str(out_dir)])


def test_pass_scenario_exits_zero_and_writes_report(tmp_path):
    rc = run_gate(PASS_SCENARIO, tmp_path)
    assert rc == 0

    report = json.loads((tmp_path / "eval_report.json").read_text(encoding="utf-8"))
    assert report["verdict"] == "PASS"
    assert report["n_pass"] == 10 and report["n_fail"] == 0
    assert report["driver"] == "scripted"
    # DISP-21: report ghi provider/model để phân biệt các run A/B
    assert report["provider"] == "scripted"
    assert report["model"] == "scripted-model"
    assert report["prompt_id"] == "extract_update"
    assert report["prompt_version"]  # lấy từ registry.yaml, không rỗng
    assert len(report["cases"]) == 10


def test_fail_scenario_exits_nonzero_and_marks_right_case(tmp_path):
    rc = run_gate(FAIL_SCENARIO, tmp_path)
    assert rc != 0

    report = json.loads((tmp_path / "eval_report.json").read_text(encoding="utf-8"))
    assert report["verdict"] == "FAIL"
    assert report["n_fail"] == 1
    by_id = {c["case_id"]: c for c in report["cases"]}
    assert by_id["B2"]["passed"] is False
    assert any("type=" in r for r in by_id["B2"]["reasons"])
    others = [c for c in report["cases"] if c["case_id"] != "B2"]
    assert all(c["passed"] for c in others)


def test_report_and_console_never_leak_source_text(tmp_path, capsys):
    from eval.cases import load_cases

    run_gate(FAIL_SCENARIO, tmp_path)
    console = capsys.readouterr().out
    report_raw = (tmp_path / "eval_report.json").read_text(encoding="utf-8")
    runs_raw = (tmp_path / "eval_runs.jsonl").read_text(encoding="utf-8")
    for case in load_cases():
        assert case.source_text not in console
        assert case.source_text not in report_raw
        assert case.source_text not in runs_raw


def test_runs_jsonl_appends_one_line_per_run(tmp_path):
    run_gate(PASS_SCENARIO, tmp_path)
    run_gate(FAIL_SCENARIO, tmp_path)

    lines = [json.loads(l) for l in
             (tmp_path / "eval_runs.jsonl").read_text(encoding="utf-8").splitlines()]
    assert len(lines) == 2
    assert lines[0]["n_pass"] == 10
    assert lines[1]["n_fail"] == 1
    assert lines[1]["cases"]["B2"] == "FAIL"
    assert all({"ts", "driver", "provider", "model", "n_pass", "n_fail", "cases",
                "prompt_version"} <= set(l) for l in lines)
    assert all(l["provider"] == "scripted" for l in lines)  # DISP-21

    # report giữ verdict MỚI NHẤT (run fail sau cùng)
    report = json.loads((tmp_path / "eval_report.json").read_text(encoding="utf-8"))
    assert report["verdict"] == "FAIL"


def test_scenario_missing_case_breaks_loudly(tmp_path):
    partial = {"B1": json.loads(PASS_SCENARIO.read_text(encoding="utf-8"))["B1"]}
    script = tmp_path / "partial.json"
    script.write_text(json.dumps(partial), encoding="utf-8")
    try:
        run_gate(script, tmp_path)
    except KeyError as exc:
        assert "B2" in str(exc)
    else:
        raise AssertionError("kịch bản thiếu ca phải raise KeyError")


def test_malformed_json_response_fails_case_without_crashing_gate(tmp_path):
    scenario = json.loads(PASS_SCENARIO.read_text(encoding="utf-8"))
    scenario["N3"] = '{"summary": "json hỏng bịa", '  # string thô → phát as-is
    script = tmp_path / "broken.json"
    script.write_text(json.dumps(scenario, ensure_ascii=False), encoding="utf-8")

    rc = run_gate(script, tmp_path)
    assert rc != 0
    report = json.loads((tmp_path / "eval_report.json").read_text(encoding="utf-8"))
    by_id = {c["case_id"]: c for c in report["cases"]}
    assert by_id["N3"]["passed"] is False
    assert any(r.startswith("exception=") for r in by_id["N3"]["reasons"])
    assert by_id["N4"]["passed"] is True  # ca sau không bị lây
