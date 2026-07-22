"""Gate một lệnh: `python -m eval.gate` — chạy 10 ca held-out BA/01 §4, fail ≥1 ca → exit ≠ 0.

- --driver scripted (MẶC ĐỊNH): --script <file JSON> phát response cho từng ca —
  test cấu trúc gate, không chạm model, không cache, không mạng. Trong file kịch
  bản, chuỗi "__SOURCE_TEXT__" được thay bằng source_text của ca LÚC RUNTIME
  (giữ luật held-out: file kịch bản không được chứa câu chữ ca chấm).
- --driver real: AIAdapter thật, AI_CACHE theo env (mặc định on). TUYỆT ĐỐI không
  set DEMO_LIVE — gặp DEMO_LIVE=1 là từ chối chạy (không đốt bypass cache demo).
  Đường này chỉ chạy tay khi có FPT key.

Console + report chỉ in mã ca / PASS-FAIL / nhãn lý do — KHÔNG BAO GIỜ in text nguồn.
Ghi eval/out/eval_report.json (verdict mới nhất) + append eval/out/eval_runs.jsonl.
"""

from __future__ import annotations

import argparse
import dataclasses
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml

from llm.adapter import AIAdapter
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.adapter.facade import complete_structured
from llm.config import Config, load_config
from llm.prompts.loader import prompt_dir
from llm.schemas.extraction import ExtractionResult

from eval.cases import EvalCase, load_cases
from eval.grading import GradeResult, grade_case

PROMPT_ID = "extract_update"
SOURCE_TEXT_PLACEHOLDER = "__SOURCE_TEXT__"
DEFAULT_OUT_DIR = Path(__file__).resolve().parent / "out"


def _prompt_meta() -> tuple[str, str]:
    """(version, sha256) của prompt từ registry.yaml — registry là nguồn tra cứu."""
    registry_path = prompt_dir() / "registry.yaml"
    registry = yaml.safe_load(registry_path.read_text(encoding="utf-8"))
    entries = {e["id"]: e for e in registry["prompts"]}
    entry = entries[PROMPT_ID]  # thiếu → KeyError gãy to, đúng ý
    return str(entry["version"]), str(entry["sha256"])


def _provider_model(config: Config) -> tuple[str, str]:
    """(provider, model) từ config của run — DISP-21: phân biệt các run A/B
    (đổi provider/model qua env là thấy ngay trong report/runs, không phải đoán)."""
    model_by_provider = {
        "fpt": config.fpt_model,
        "openrouter": config.openrouter_model,
        "gemini": config.gemini_model,
        "scripted": "scripted-model",  # khớp model mặc định của ScriptedDriver
    }
    return config.ai_primary, model_by_provider.get(config.ai_primary) or "unknown"


def _substitute(node, source_text: str):
    """Thay __SOURCE_TEXT__ trong mọi string value của kịch bản (đệ quy)."""
    if isinstance(node, str):
        return node.replace(SOURCE_TEXT_PLACEHOLDER, source_text)
    if isinstance(node, list):
        return [_substitute(item, source_text) for item in node]
    if isinstance(node, dict):
        return {key: _substitute(value, source_text) for key, value in node.items()}
    return node


def _run_case(case: EvalCase, adapter: AIAdapter) -> GradeResult:
    try:
        output, _provider, _request_id = complete_structured(
            prompt_id=PROMPT_ID,
            input_text=case.source_text,
            schema=ExtractionResult,
            source_id=case.case_id,
            adapter=adapter,
        )
    except Exception as exc:  # held-out: chỉ in tên class — message có thể chứa text nguồn
        return GradeResult(case_id=case.case_id, passed=False, reasons=[f"exception={type(exc).__name__}"])
    return grade_case(case, output)


def _run_scripted(
    cases: list[EvalCase], script_path: Path, out_dir: Path
) -> tuple[list[GradeResult], Config]:
    scenario = json.loads(script_path.read_text(encoding="utf-8"))
    missing = [c.case_id for c in cases if c.case_id not in scenario]
    if missing:
        raise KeyError(f"kịch bản {script_path} thiếu ca {missing}")

    config = dataclasses.replace(
        load_config(),
        ai_primary="scripted",
        ai_cache=False,  # scripted không được ghi/đọc cache chung
        demo_live=False,
        ai_log_dir=str(out_dir / "logs"),
    )
    results = []
    for case in cases:
        payload = scenario[case.case_id]
        if isinstance(payload, str):
            text = payload.replace(SOURCE_TEXT_PLACEHOLDER, case.source_text)
        else:
            text = json.dumps(_substitute(payload, case.source_text), ensure_ascii=False)
        # Adapter + driver MỚI cho từng ca: response lệch/hết không lây sang ca sau.
        adapter = AIAdapter(config=config, drivers={"scripted": ScriptedDriver([text])})
        results.append(_run_case(case, adapter))
    return results, config


def _run_real(cases: list[EvalCase]) -> tuple[list[GradeResult], Config]:
    config = load_config()  # AI_CACHE theo env — mặc định on (chấm qua cache khi có key)
    if config.demo_live:
        raise SystemExit("DEMO_LIVE=1 — eval gate từ chối chạy, không đốt bypass cache demo")
    adapter = AIAdapter(config=config)
    return [_run_case(case, adapter) for case in cases], config


def _write_reports(
    out_dir: Path, driver: str, results: list[GradeResult], provider: str, model: str
) -> dict:
    prompt_version, prompt_sha256 = _prompt_meta()
    n_pass = sum(1 for r in results if r.passed)
    report = {
        "ts": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "driver": driver,
        "provider": provider,
        "model": model,
        "prompt_id": PROMPT_ID,
        "prompt_version": prompt_version,
        "prompt_sha256": prompt_sha256,
        "n_pass": n_pass,
        "n_fail": len(results) - n_pass,
        "verdict": "PASS" if n_pass == len(results) else "FAIL",
        "cases": [dataclasses.asdict(r) for r in results],
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "eval_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    run_line = {
        "ts": report["ts"],
        "driver": driver,
        "provider": provider,
        "model": model,
        "n_pass": report["n_pass"],
        "n_fail": report["n_fail"],
        "cases": {r.case_id: "PASS" if r.passed else "FAIL" for r in results},
        "prompt_version": prompt_version,
    }
    with (out_dir / "eval_runs.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(run_line, ensure_ascii=False) + "\n")
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m eval.gate", description=__doc__)
    parser.add_argument("--driver", choices=["scripted", "real"], default="scripted")
    parser.add_argument("--script", type=Path, help="file kịch bản JSON (bắt buộc với scripted)")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    args = parser.parse_args(argv)

    cases = load_cases()
    if args.driver == "scripted":
        if args.script is None:
            parser.error("--driver scripted cần --script <file kịch bản JSON>")
        results, config = _run_scripted(cases, args.script, args.out_dir)
    else:
        results, config = _run_real(cases)

    provider, model = _provider_model(config)
    report = _write_reports(args.out_dir, args.driver, results, provider, model)
    for r in results:
        line = f"{r.case_id} {'PASS' if r.passed else 'FAIL'}"
        if r.reasons:
            line += "  " + "; ".join(r.reasons)
        print(line)
    print(
        f"extract gate: {report['n_pass']}/{len(results)} PASS — driver={args.driver}, "
        f"prompt {PROMPT_ID} v{report['prompt_version']}"
    )
    return 0 if report["verdict"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
