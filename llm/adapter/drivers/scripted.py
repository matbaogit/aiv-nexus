# llm/adapter/drivers/scripted.py — driver kịch bản cho test/offline. CẤM DEMO
# (base.py raise DemoLiveViolation nếu DEMO_LIVE=1 mà driver active là scripted).
# Response đi qua ĐÚNG đường parse/validate của base.py như driver thật.
from __future__ import annotations

from llm.adapter.drivers import RawResponse
from llm.adapter.errors import ScriptedExhausted


class ScriptedDriver:
    """Phát lại list response soạn sẵn, mỗi call pop(0).

    - Phần tử là str → trả về như text model.
    - Phần tử là Exception → raise (mô phỏng timeout/429/connect error... trong test).
    - Hết list → ScriptedExhausted: test thiếu kịch bản, phải lộ ngay.
    `name` cho phép test đóng vai một provider trong bảng fallback; scripted vẫn
    bị cấm demo qua isinstance check ở base.py, không phụ thuộc name.
    """

    scripted = True

    def __init__(self, responses: list, name: str = "scripted", model: str = "scripted-model"):
        self._responses = list(responses)
        self.name = name
        self.model = model
        self.calls: list[dict] = []  # ghi lại (system, user) từng lần để test soi message

    def call(self, system: str, user: str) -> RawResponse:
        self.calls.append({"system": system, "user": user})
        if not self._responses:
            raise ScriptedExhausted(
                f"scripted driver exhausted sau {len(self.calls) - 1} response — test thiếu kịch bản"
            )
        item = self._responses.pop(0)
        if isinstance(item, BaseException):
            raise item
        return RawResponse(
            text=item, provider=self.name, request_id=f"{self.name}-scripted-{len(self.calls)}"
        )
