"""Schema output cho Memory Search composer (DISP-09).

Hợp đồng fail-closed: INSUFFICIENT_EVIDENCE → answer null + supporting_ids [].
Câu từ chối cố định do BACKEND render từ env (một nguồn sự thật duy nhất) —
llm/ không bao giờ tự soạn câu từ chối.
"""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class AnswerStatus(str, Enum):
    answered = "ANSWERED"
    insufficient_evidence = "INSUFFICIENT_EVIDENCE"


class SearchAnswer(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answer_status: AnswerStatus
    answer: Optional[str] = Field(
        description="Câu trả lời tiếng Việt chỉ dựa trên evidence. null khi INSUFFICIENT_EVIDENCE."
    )
    supporting_ids: list[str] = Field(
        description=(
            "Id các evidence block đã dùng — PHẢI ⊆ tập id được cấp. "
            "ANSWERED mà rỗng là không hợp lệ (facade hạ về no-evidence)."
        )
    )
