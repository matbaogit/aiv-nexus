"""Schema output cho Pulse explain composer (DISP-11, CR-011 D5).

Risk do rule engine tính — AI CHỈ điền ai_explanation (+ diễn đạt suggested_action).
Không có field nào cho level/rule: model không được trả về thứ nó không được quyết.
"""

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class PulseExplanation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    explanation: str = Field(
        min_length=1,
        description="1-2 câu tiếng Việt nêu TÁC ĐỘNG vận hành của card — không tự đánh giá risk.",
    )
    suggested_action: Optional[str] = Field(
        description=(
            "Việc NGƯỜI làm tiếp theo. Card có sẵn action → diễn đạt gọn, giữ nguyên "
            "người/việc; không có căn cứ rõ trong card → null."
        )
    )
