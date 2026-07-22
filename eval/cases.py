"""Loader 10 ca chấm từ docs/BA/01 §4 — đọc LÚC RUNTIME, không copy vào code.

File BA đổi cấu trúc/thiếu ca → raise ngay (gãy to, không gãy ngầm).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
BA_01_PATH = REPO_ROOT / "docs" / "BA" / "01_glossary_and_blocker_definition.md"

BLOCKER_TYPE_LABELS = {"external_dependency", "approval", "resource_access", "capacity", "partial"}
EXPECTED_CASE_IDS = ["B1", "B2", "B3", "B4", "B5", "N1", "N2", "N3", "N4", "N5"]

# | B1 | *"..."* | `external_dependency` | Mở form đăng ký |
# | N4 | *"..."* | `Task` (todo) | ... |
_ROW_RE = re.compile(
    r'^\|\s*([BN]\d+)\s*\|\s*\*"(.+?)"\*\s*\|\s*`([^`]+)`[^|]*\|\s*(.+?)\s*\|\s*$'
)
_SECTION_4_RE = re.compile(r"(?ms)^## 4\..*?(?=^## \d|\Z)")


@dataclass(frozen=True)
class EvalCase:
    case_id: str
    source_text: str
    expected_label: str
    # Cột 4 bảng B ("Chặn việc gì"). Ca N cột 4 là giải thích, không phải work → None.
    expected_blocked_work: str | None


def load_cases(path: Path = BA_01_PATH) -> list[EvalCase]:
    text = Path(path).read_text(encoding="utf-8")
    section = _SECTION_4_RE.search(text)
    if section is None:
        raise RuntimeError(f"{path}: không tìm thấy section '## 4' — file BA đã đổi cấu trúc?")

    cases: list[EvalCase] = []
    for line in section.group(0).splitlines():
        m = _ROW_RE.match(line.strip())
        if not m:
            continue
        case_id, source_text, label, col4 = m.groups()
        is_blocker_case = case_id.startswith("B")
        if is_blocker_case and label not in BLOCKER_TYPE_LABELS:
            raise RuntimeError(f"{path}: ca {case_id} có nhãn `{label}` ngoài enum blocker type")
        cases.append(
            EvalCase(
                case_id=case_id,
                source_text=source_text,
                expected_label=label,
                expected_blocked_work=col4 if is_blocker_case else None,
            )
        )

    got_ids = [c.case_id for c in cases]
    if got_ids != EXPECTED_CASE_IDS:
        raise RuntimeError(
            f"{path}: bảng §4 phải có đúng 10 ca {EXPECTED_CASE_IDS}, đọc được {got_ids} — "
            "file BA đổi thì eval phải gãy to, không gãy ngầm"
        )
    return cases
