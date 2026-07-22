"""Pydantic mirror của docs/BA/02_extraction_contract.json (BA-P0.3) — contract là nguồn chuẩn.

Map 1-1, không thêm bớt field. extra="forbid" trên mọi model vì contract đặt
additionalProperties=false. risk_or_concern / insufficient_evidence KHÔNG nằm trong
BlockerType — hai nhãn đó không tạo record, đi vào missing_information (docs/BA/01 §5).
"""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TaskStatus(str, Enum):
    todo = "todo"
    in_progress = "in_progress"
    blocked = "blocked"
    done = "done"


class BlockerType(str, Enum):
    external_dependency = "external_dependency"
    approval = "approval"
    resource_access = "resource_access"
    capacity = "capacity"
    partial = "partial"


class CompletedItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    source_quote: str = Field(description="Trích nguyên văn từ source.")


class Task(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    status: TaskStatus
    owner: Optional[str] = Field(description="null nếu source không nói ai. CẤM đoán.")
    team: Optional[str]
    deadline_text: Optional[str] = Field(
        description=(
            "Giữ NGUYÊN VĂN cách source viết: 'thứ Năm', 'tuần sau', '20/7'. "
            "KHÔNG tự quy đổi ra ngày cụ thể — backend quy đổi, neo theo created_at."
        )
    )
    source_quote: str


class Blocker(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    type: BlockerType
    affected_work: str = Field(
        description=(
            "BẮT BUỘC — việc cụ thể nào đang đứng. Không chỉ ra được việc nào "
            "→ KHÔNG phải blocker → đưa vào missing_information."
        )
    )
    dependency_owner_or_team: Optional[str] = Field(
        description="Ai/team nào đang giữ điều kiện. null nếu source không nói."
    )
    deadline_text: Optional[str] = Field(
        description="Nguyên văn. Thiếu → null. Deadline KHÔNG bắt buộc để là blocker."
    )
    suggested_action: Optional[str] = Field(
        description="ĐỀ XUẤT, không phải fact. UI phải hiện tách khỏi fact."
    )
    source_quote: str


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    rationale: Optional[str] = Field(
        description="null nếu source không nêu lý do. CẤM tự nghĩ ra lý do."
    )
    decided_by: Optional[str] = Field(description="Lấy từ source. null nếu không rõ ai quyết.")
    source_quote: str


class ExtractionResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    summary: str = Field(
        description="Tóm tắt 1-2 câu nội dung update. Không thêm thông tin không có trong source."
    )
    completed_items: list[CompletedItem]
    tasks: list[Task]
    blockers: list[Blocker]
    decisions: list[Decision]
    missing_information: list[str] = Field(
        description=(
            "Chỗ máy thấy chưa rõ, cần người hỏi lại — gồm field thiếu, câu mơ hồ "
            "không liên kết được work item, lo lắng chung không chỉ ra việc nào."
        )
    )
