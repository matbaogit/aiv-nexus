"""DISP-02 — hai validator đồng thuận trên docs/BA/02_extraction_contract.json.

Mọi sample hợp lệ phải pass CẢ jsonschema.validate(contract) LẪN pydantic; mọi sample
sai phải bị CẢ HAI từ chối (jsonschema không coerce → chặn luôn coercion im lặng phía
pydantic). Sample tự viết ngắn, không lấy từ fixtures/.
"""

import copy
import json
import re
from pathlib import Path

import jsonschema
import pytest
from pydantic import ValidationError

from llm.schemas.extraction import (
    Blocker,
    BlockerType,
    CompletedItem,
    Decision,
    ExtractionResult,
    Task,
    TaskStatus,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
CONTRACT = json.loads(
    (REPO_ROOT / "docs/BA/02_extraction_contract.json").read_text(encoding="utf-8")
)


def valid_sample() -> dict:
    return {
        "summary": "Đã gửi email diễn giả; form đăng ký chờ poster; team chốt làm offline.",
        "completed_items": [
            {
                "title": "Gửi email mời diễn giả",
                "source_quote": "Đã gửi email mời diễn giả xong hôm qua.",
            }
        ],
        "tasks": [
            {
                "title": "Viết kế hoạch truyền thông",
                "status": "in_progress",
                "owner": None,
                "team": "Truyền thông",
                "deadline_text": "thứ Sáu",
                "source_quote": "Tuần này làm kế hoạch truyền thông, hạn thứ Sáu.",
            }
        ],
        "blockers": [
            {
                "title": "Chờ poster final từ team Design",
                "type": "external_dependency",
                "affected_work": "Mở form đăng ký",
                "dependency_owner_or_team": "team Design",
                "deadline_text": None,
                "suggested_action": None,
                "source_quote": "Form đăng ký chưa mở được vì còn chờ poster final.",
            }
        ],
        "decisions": [
            {
                "title": "Tổ chức offline",
                "rationale": None,
                "decided_by": None,
                "source_quote": "Team chốt tổ chức offline.",
            }
        ],
        "missing_information": ["Chưa rõ ai phụ trách kế hoạch truyền thông."],
    }


def assert_both_accept(sample: dict) -> None:
    jsonschema.validate(instance=sample, schema=CONTRACT)
    ExtractionResult.model_validate(sample)


def assert_both_reject(sample: dict) -> None:
    with pytest.raises(jsonschema.ValidationError):
        jsonschema.validate(instance=sample, schema=CONTRACT)
    with pytest.raises(ValidationError):
        ExtractionResult.model_validate(sample)


# --- (a) sample hợp lệ: hai validator đồng thuận ---------------------------------


def test_valid_sample_passes_both_validators():
    assert_both_accept(valid_sample())


# --- (b) sample sai: cả hai cùng từ chối -----------------------------------------


def test_blocker_missing_source_quote_rejected_by_both():
    sample = valid_sample()
    del sample["blockers"][0]["source_quote"]
    assert_both_reject(sample)


def test_blocker_type_risk_or_concern_rejected_by_both():
    # risk_or_concern KHÔNG nằm trong enum — không tạo record, đi vào missing_information
    sample = valid_sample()
    sample["blockers"][0]["type"] = "risk_or_concern"
    assert_both_reject(sample)


def test_blocker_type_insufficient_evidence_rejected_by_both():
    sample = valid_sample()
    sample["blockers"][0]["type"] = "insufficient_evidence"
    assert_both_reject(sample)


def test_unknown_field_top_level_rejected_by_both():
    sample = valid_sample()
    sample["confidence"] = 0.9
    assert_both_reject(sample)


def test_unknown_field_nested_rejected_by_both():
    sample = valid_sample()
    sample["blockers"][0]["severity"] = "high"
    assert_both_reject(sample)


# --- (c) + (d) nullable đúng chỗ contract cho phép -------------------------------


def test_blocker_without_deadline_is_valid():
    # Deadline KHÔNG bắt buộc để là blocker (CR-011 đảo BA-D-005 cũ)
    sample = valid_sample()
    assert sample["blockers"][0]["deadline_text"] is None
    assert_both_accept(sample)


def test_task_owner_null_is_valid():
    sample = valid_sample()
    assert sample["tasks"][0]["owner"] is None
    assert_both_accept(sample)


def test_owner_key_must_still_be_present():
    # nullable nhưng vẫn required: thiếu hẳn key owner là sai contract
    sample = valid_sample()
    del sample["tasks"][0]["owner"]
    assert_both_reject(sample)


# --- enum + field map 1-1 với contract (DoD: không thừa thiếu) -------------------


def test_enums_mirror_contract_exactly():
    contract_status = CONTRACT["properties"]["tasks"]["items"]["properties"]["status"]["enum"]
    contract_btype = CONTRACT["properties"]["blockers"]["items"]["properties"]["type"]["enum"]
    assert [s.value for s in TaskStatus] == contract_status
    assert [b.value for b in BlockerType] == contract_btype


@pytest.mark.parametrize(
    ("model", "node_path"),
    [
        (ExtractionResult, []),
        (CompletedItem, ["completed_items"]),
        (Task, ["tasks"]),
        (Blocker, ["blockers"]),
        (Decision, ["decisions"]),
    ],
)
def test_fields_mirror_contract_exactly(model, node_path):
    node = CONTRACT
    for key in node_path:
        node = node["properties"][key]["items"]
    assert set(model.model_fields) == set(node["properties"])
    assert sorted(node["required"]) == sorted(node["properties"])  # contract: mọi key required
    assert all(f.is_required() for f in model.model_fields.values())
    assert node["additionalProperties"] is False
    assert model.model_config.get("extra") == "forbid"


def test_deadline_text_stays_verbatim_string():
    # deadline_text là string nguyên văn — không được parse/quy đổi thành date
    sample = valid_sample()
    sample["tasks"][0]["deadline_text"] = "thứ Năm"
    assert_both_accept(sample)
    parsed = ExtractionResult.model_validate(copy.deepcopy(sample))
    assert parsed.tasks[0].deadline_text == "thứ Năm"


# --- DISP-04/05: few-shot trong prompt không bao giờ lệch schema ------------------
# DISP-05: example là bộ TỔNG HỢP bịa mới (held-out BA/01 §4 + BA/04 + U-01 + CR-012
# để dành chấm điểm) — test neo vào HÀNH VI + verbatim theo Input của chính example,
# không neo vào nội dung held-out.

PROMPT_MD = REPO_ROOT / "llm/prompts/extract_update.md"


def _fewshot_output_blocks() -> list[dict]:
    content = PROMPT_MD.read_text(encoding="utf-8")
    # Block JSON của example bắt đầu "{" và kết thúc "}" ở cột 0
    return [json.loads(b) for b in re.findall(r"(?ms)^\{$.*?^\}$", content)]


def _example_pairs() -> list[tuple[str, dict]]:
    """[(source_text của Input, Output đã parse)] cho từng '## Example'."""
    content = PROMPT_MD.read_text(encoding="utf-8")
    pairs = []
    for chunk in content.split("## Example")[1:]:
        src = re.search(r"(?ms)^<source[^>]*>\n(.*?)\n</source>$", chunk).group(1)
        out = re.search(r"(?ms)^\{$.*?^\}$", chunk).group(0)
        pairs.append((src, json.loads(out)))
    return pairs


def test_every_fewshot_output_passes_both_validators():
    blocks = _fewshot_output_blocks()
    assert len(blocks) == 8, "extract_update.md phải có đúng 8 example Output (Example 8 null-owner gap — DISP-CR-missinfo)"
    for sample in blocks:
        assert_both_accept(sample)


def test_every_source_quote_is_verbatim_from_its_own_example_input():
    # enforce-schema-evidence-gates: quote không paraphrase; deadline_text nguyên văn
    pairs = _example_pairs()
    assert len(pairs) == 8
    for src, out in pairs:
        records = out["completed_items"] + out["tasks"] + out["blockers"] + out["decisions"]
        for record in records:
            assert record["source_quote"] in src
        for record in out["tasks"] + out["blockers"]:
            if record["deadline_text"] is not None:
                assert record["deadline_text"] in src


def test_fewshot_covers_all_five_required_behaviors():
    pairs = _example_pairs()
    outs = [out for _, out in pairs]
    blockers = [b for out in outs for b in out["blockers"]]

    # (a) external_dependency KHÔNG deadline vẫn là blocker hợp lệ
    assert any(b["type"] == "external_dependency" and b["deadline_text"] is None
               for b in blockers)
    # (b) capacity: có task cụ thể đang đứng + owner/team lấy từ metadata
    capacity_out = next(out for out in outs
                        if any(b["type"] == "capacity" for b in out["blockers"]))
    task = capacity_out["tasks"][0]
    assert task["status"] == "blocked"
    assert task["owner"] is not None and task["team"] is not None
    # (c)+(d) hai ca ÂM: không record nào, CHỈ missing_information
    negatives = [out for out in outs
                 if not (out["completed_items"] or out["tasks"]
                         or out["blockers"] or out["decisions"])]
    assert len(negatives) == 2
    for out in negatives:
        assert out["missing_information"]


def test_multi_affected_work_example_keeps_join_convention():
    pairs = _example_pairs()
    multi = [out for _, out in pairs
             if any("; " in b["affected_work"] for b in out["blockers"])]
    assert len(multi) == 1
    out = multi[0]
    assert len(out["blockers"]) == 1  # MỘT điều kiện chặn nhiều việc → vẫn MỘT blocker
    blocker = out["blockers"][0]
    # Convention tạm theo backend BlockerOut.affected_work: str — nối bằng "; "
    parts = blocker["affected_work"].split("; ")
    assert len(parts) == 3
    assert all(part and part == part.strip() for part in parts)
    assert out["completed_items"], "ca multi giữ completed item tách riêng khỏi blocker"
