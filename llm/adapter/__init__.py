# llm/adapter — public surface cho backend (backend/app/llm_client.py import từ đây).
from llm.adapter.base import AIAdapter, AIResult
from llm.adapter.budget import BudgetExceeded, CallBudget, DEFAULT_CAPS
from llm.adapter.errors import (
    AIErrorClass,
    DemoLiveViolation,
    MissingCredentials,
    ProcessingFailure,
    ScriptedExhausted,
    classify,
)
from llm.adapter.facade import complete_structured  # sau base/budget/errors — tránh vòng import

__all__ = [
    "AIAdapter",
    "AIResult",
    "complete_structured",
    "AIErrorClass",
    "BudgetExceeded",
    "CallBudget",
    "DEFAULT_CAPS",
    "DemoLiveViolation",
    "MissingCredentials",
    "ProcessingFailure",
    "ScriptedExhausted",
    "classify",
]
