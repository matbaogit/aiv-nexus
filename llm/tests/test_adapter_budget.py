# DoD (d): chạm quá cap → BudgetExceeded ngay (bug, không phải retry).
from __future__ import annotations

import httpx
import pytest

from llm.adapter.base import AIAdapter
from llm.adapter.budget import DEFAULT_CAPS, BudgetExceeded, CallBudget
from llm.adapter.drivers.scripted import ScriptedDriver
from llm.tests.conftest import OK_JSON, base_kwargs


def test_default_caps():
    assert DEFAULT_CAPS == {"extract": 3, "search": 6, "pulse_explain": 3}
    assert CallBudget.for_scope("extract").cap == 3
    assert CallBudget.for_scope("search").cap == 6


def test_touch_over_cap_raises_budget_exceeded(adapter_env):
    # cap=1: lần chạm 1 (timeout) tiêu hết budget → lần chạm 2 nổ BudgetExceeded
    budget = CallBudget(1, scope="extract")
    adapter = AIAdapter(
        drivers={"scripted": ScriptedDriver([httpx.TimeoutException("slow"), OK_JSON])},
        sleep=lambda s: None,
    )
    with pytest.raises(BudgetExceeded):  # nổ thẳng, KHÔNG bọc thành ProcessingFailure
        adapter.complete(**base_kwargs(), budget=budget)
    assert budget.used == 1


def test_budget_counts_every_touch_across_calls(adapter_env, monkeypatch):
    monkeypatch.setenv("AI_CACHE", "off")  # tránh cache hit làm sai phép đếm
    budget = CallBudget(2, scope="extract")
    adapter = AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON, OK_JSON, OK_JSON])})
    adapter.complete(**base_kwargs(), budget=budget)
    adapter.complete(**base_kwargs(user="INPUT 2"), budget=budget)
    assert budget.remaining == 0
    with pytest.raises(BudgetExceeded):
        adapter.complete(**base_kwargs(user="INPUT 3"), budget=budget)


def test_cache_hit_does_not_spend_budget(adapter_env):
    AIAdapter(drivers={"scripted": ScriptedDriver([OK_JSON])}).complete(**base_kwargs())

    budget = CallBudget(1, scope="extract")
    budget.spend()  # cap đã cạn — nhưng cache hit không chạm model nên vẫn OK
    result = AIAdapter(drivers={"scripted": ScriptedDriver([])}).complete(
        **base_kwargs(), budget=budget
    )
    assert result.meta["cached"] is True
