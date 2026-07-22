"""Loader đọc đủ 10 ca từ docs/BA/01 thật — assert count + case_id + nhãn,
KHÔNG assert nội dung text (held-out)."""

import pytest

from eval.cases import (
    BA_01_PATH,
    BLOCKER_TYPE_LABELS,
    EXPECTED_CASE_IDS,
    load_cases,
)


def test_loads_exactly_ten_cases_from_real_ba_file():
    cases = load_cases()
    assert [c.case_id for c in cases] == EXPECTED_CASE_IDS
    assert BA_01_PATH.is_file()


def test_case_shape_without_touching_content():
    for case in load_cases():
        assert case.source_text.strip()  # có text, không soi nội dung
        if case.case_id.startswith("B"):
            assert case.expected_label in BLOCKER_TYPE_LABELS
            assert case.expected_blocked_work and case.expected_blocked_work.strip()
        else:
            assert case.expected_label.strip()
            assert case.expected_blocked_work is None


def test_b_labels_cover_all_five_blocker_types():
    labels = {c.expected_label for c in load_cases() if c.case_id.startswith("B")}
    assert labels == BLOCKER_TYPE_LABELS


def test_missing_case_breaks_loudly(tmp_path):
    # File giả TỰ BỊA đúng format bảng nhưng thiếu ca → loader phải raise, không gãy ngầm
    fake = tmp_path / "ba01.md"
    fake.write_text(
        "## 4. Mười ví dụ\n\n"
        '| B1 | *"Câu bịa số một."* | `external_dependency` | Việc bịa |\n'
        '| N1 | *"Câu bịa số hai."* | `risk_or_concern` | Giải thích bịa |\n'
        "\n## 5. Phần sau\n",
        encoding="utf-8",
    )
    with pytest.raises(RuntimeError, match="10 ca"):
        load_cases(path=fake)


def test_missing_section_breaks_loudly(tmp_path):
    fake = tmp_path / "ba01.md"
    fake.write_text("# File bịa không có section 4\n", encoding="utf-8")
    with pytest.raises(RuntimeError, match="## 4"):
        load_cases(path=fake)


def test_b_case_with_label_outside_enum_breaks_loudly(tmp_path):
    fake = tmp_path / "ba01.md"
    fake.write_text(
        "## 4. Mười ví dụ\n\n"
        '| B1 | *"Câu bịa."* | `nhan_la_hoac` | Việc bịa |\n'
        "\n## 5. Phần sau\n",
        encoding="utf-8",
    )
    with pytest.raises(RuntimeError, match="ngoài enum"):
        load_cases(path=fake)
