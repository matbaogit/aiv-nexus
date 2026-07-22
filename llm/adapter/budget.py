# llm/adapter/budget.py — cap cứng số lần chạm model mỗi pipeline-run
# (RESEARCH-AI-ARCHITECTURE §2 bất biến 1: vượt cap = BUG, raise ngay,
# không có đường "gọi thêm một lần nữa xem sao").
from __future__ import annotations

DEFAULT_CAPS = {
    "extract": 3,
    "search": 6,
    "pulse_explain": 3,
}


class BudgetExceeded(Exception):
    """Vượt cap chạm model — đây là bug của pipeline, không phải lỗi để retry."""


class CallBudget:
    """Đếm MỌI lần chạm model trong 1 pipeline-run (kể cả resample/repair/failover)."""

    def __init__(self, cap: int, scope: str = "unspecified"):
        if cap < 1:
            raise ValueError("cap phải >= 1")
        self.cap = cap
        self.scope = scope
        self.used = 0

    @classmethod
    def for_scope(cls, scope: str) -> "CallBudget":
        return cls(DEFAULT_CAPS[scope], scope=scope)

    def spend(self) -> None:
        if self.used >= self.cap:
            raise BudgetExceeded(
                f"budget scope={self.scope} đã chạm {self.used}/{self.cap} lần — "
                "vượt cap là bug, không retry"
            )
        self.used += 1

    @property
    def remaining(self) -> int:
        return self.cap - self.used
