"""Chấm từng nhánh của grading trên ExtractionResult TỰ BỊA (không dùng text ca chấm).

Mỗi nhánh pass có ít nhất 1 test âm. reasons chỉ được chứa nhãn/số đếm.
"""

import pytest

from llm.schemas.extraction import ExtractionResult

from eval.cases import EvalCase
from eval.grading import grade_case

# Nguồn TỰ BỊA — không phải ca chấm BA/01 §4
FAKE_SOURCE = "Máy in màu đang hỏng nên tài liệu hướng dẫn chưa in được, chờ anh Bảy sửa."

B_CASE = EvalCase(
    case_id="B1",
    source_text=FAKE_SOURCE,
    expected_label="external_dependency",
    expected_blocked_work="In tài liệu hướng dẫn",
)


def make_result(**overrides) -> ExtractionResult:
    base = {
        "summary": "Tóm tắt bịa.",
        "completed_items": [],
        "tasks": [],
        "blockers": [],
        "decisions": [],
        "missing_information": [],
    }
    base.update(overrides)
    return ExtractionResult.model_validate(base)


def make_blocker(**overrides) -> dict:
    blocker = {
        "title": "Chờ sửa máy in",
        "type": "external_dependency",
        "affected_work": "In tài liệu hướng dẫn",
        "dependency_owner_or_team": "anh Bảy",
        "deadline_text": None,
        "suggested_action": None,
        "source_quote": "Máy in màu đang hỏng nên tài liệu hướng dẫn chưa in được",
    }
    blocker.update(overrides)
    return blocker


def n_case(case_id: str, label: str = "nhan_bia") -> EvalCase:
    return EvalCase(case_id=case_id, source_text=FAKE_SOURCE, expected_label=label,
                    expected_blocked_work=None)


# --- B: đúng 1 blocker, đúng type, affected_work không rỗng, quote verbatim ------


def test_b_case_perfect_passes():
    grade = grade_case(B_CASE, make_result(blockers=[make_blocker()]))
    assert grade.passed and grade.reasons == []


def test_b_case_zero_blockers_fails():
    grade = grade_case(B_CASE, make_result())
    assert not grade.passed
    assert "blockers=0, expected=1" in grade.reasons


def test_b_case_two_blockers_fails():
    grade = grade_case(B_CASE, make_result(blockers=[make_blocker(), make_blocker()]))
    assert not grade.passed
    assert "blockers=2, expected=1" in grade.reasons


def test_b_case_wrong_type_fails():
    grade = grade_case(B_CASE, make_result(blockers=[make_blocker(type="approval")]))
    assert not grade.passed
    assert "type=approval, expected=external_dependency" in grade.reasons


def test_b_case_blank_affected_work_fails():
    grade = grade_case(B_CASE, make_result(blockers=[make_blocker(affected_work="   ")]))
    assert not grade.passed
    assert "affected_work=empty" in grade.reasons


def test_b_case_paraphrased_quote_fails_verbatim_gate():
    grade = grade_case(
        B_CASE,
        make_result(blockers=[make_blocker(source_quote="Máy in hỏng nên chưa in được")]),
    )
    assert not grade.passed
    assert "source_quote=not-verbatim" in grade.reasons


def test_reasons_never_contain_source_text():
    grade = grade_case(
        B_CASE,
        make_result(blockers=[make_blocker(type="approval", source_quote="quote bịa lệch")]),
    )
    for reason in grade.reasons:
        assert FAKE_SOURCE not in reason
        assert "quote bịa lệch" not in reason  # giá trị field cũng không được lộ


# --- N1/N2: 0 blocker VÀ missing_information không rỗng --------------------------


@pytest.mark.parametrize("case_id", ["N1", "N2"])
def test_n1_n2_pass_with_missing_information(case_id):
    result = make_result(missing_information=["Chỗ mơ hồ bịa — cần hỏi lại."])
    assert grade_case(n_case(case_id), result).passed


@pytest.mark.parametrize("case_id", ["N1", "N2"])
def test_n1_n2_fail_when_machine_sees_nothing(case_id):
    grade = grade_case(n_case(case_id), make_result())
    assert not grade.passed
    assert "missing_information=0, expected>=1" in grade.reasons


@pytest.mark.parametrize("case_id", ["N1", "N2", "N3", "N4", "N5"])
def test_any_n_case_fails_if_blocker_created(case_id):
    result = make_result(
        blockers=[make_blocker()],
        missing_information=["Ghi chú bịa."],
        completed_items=[{"title": "Việc bịa", "source_quote": FAKE_SOURCE}],
        tasks=[{"title": "Task bịa", "status": "todo", "owner": None, "team": None,
                "deadline_text": None, "source_quote": FAKE_SOURCE}],
        decisions=[{"title": "Quyết định bịa", "rationale": None, "decided_by": None,
                    "source_quote": FAKE_SOURCE}],
    )
    grade = grade_case(n_case(case_id), result)
    assert not grade.passed
    assert "blockers=1, expected=0" in grade.reasons


# --- N3: ≥1 completed_items grounded ---------------------------------------------


def test_n3_passes_with_verbatim_completed_item():
    result = make_result(completed_items=[{"title": "Việc bịa đã xong",
                                           "source_quote": "chờ anh Bảy sửa"}])
    assert grade_case(n_case("N3"), result).passed


def test_n3_fails_without_completed_items():
    grade = grade_case(n_case("N3"), make_result())
    assert not grade.passed
    assert "completed_items_grounded=0, expected>=1" in grade.reasons


def test_n3_fails_with_non_verbatim_quote():
    result = make_result(completed_items=[{"title": "Việc bịa",
                                           "source_quote": "câu không có trong nguồn"}])
    assert not grade_case(n_case("N3"), result).passed


# --- N4: ≥1 tasks (status hợp lệ) grounded ---------------------------------------


def test_n4_passes_with_verbatim_task():
    result = make_result(tasks=[{"title": "Task bịa", "status": "todo", "owner": None,
                                 "team": None, "deadline_text": None,
                                 "source_quote": "tài liệu hướng dẫn chưa in được"}])
    assert grade_case(n_case("N4"), result).passed


def test_n4_fails_without_tasks():
    grade = grade_case(n_case("N4"), make_result())
    assert not grade.passed
    assert "tasks_grounded=0, expected>=1" in grade.reasons


def test_n4_fails_with_non_verbatim_task_quote():
    result = make_result(tasks=[{"title": "Task bịa", "status": "todo", "owner": None,
                                 "team": None, "deadline_text": None,
                                 "source_quote": "câu bịa không khớp nguồn"}])
    assert not grade_case(n_case("N4"), result).passed


# --- N5: ≥1 decisions (decided_by từ nguồn hoặc null) grounded -------------------


def test_n5_passes_with_decided_by_null():
    result = make_result(decisions=[{"title": "Quyết định bịa", "rationale": None,
                                     "decided_by": None,
                                     "source_quote": "chờ anh Bảy sửa"}])
    assert grade_case(n_case("N5"), result).passed


def test_n5_passes_with_decided_by_from_source():
    result = make_result(decisions=[{"title": "Quyết định bịa", "rationale": None,
                                     "decided_by": "anh Bảy",
                                     "source_quote": "chờ anh Bảy sửa"}])
    assert grade_case(n_case("N5"), result).passed


def test_n5_fails_when_decided_by_invented():
    result = make_result(decisions=[{"title": "Quyết định bịa", "rationale": None,
                                     "decided_by": "chị Mười không có trong nguồn",
                                     "source_quote": "chờ anh Bảy sửa"}])
    grade = grade_case(n_case("N5"), result)
    assert not grade.passed
    assert "decisions_grounded=0, expected>=1" in grade.reasons


def test_n5_fails_without_decisions():
    assert not grade_case(n_case("N5"), make_result()).passed
