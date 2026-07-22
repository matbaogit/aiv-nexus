"""Pydantic theo NGUYÊN VĂN extraction contract MVP.md §BA-P0.3 (contract_version: mvp-1).

Khi Phượng phát hành docs/BA/02_extraction_contract.json: đối chiếu — vênh thì sửa ở ĐÂY
+ bump contract_version, báo Tú/Duy Đông. Không tự thêm field ngoài contract.
"""
import uuid
from datetime import datetime

from pydantic import BaseModel, Field

CONTRACT_VERSION = "mvp-1"


class CompletedItem(BaseModel):
    title: str
    source_quote: str


class TaskOut(BaseModel):
    title: str
    status: str = Field(pattern="^(todo|in_progress|blocked|done)$")
    owner: str | None = None
    team: str | None = None
    deadline_text: str | None = None
    source_quote: str


class BlockerOut(BaseModel):
    title: str
    type: str = Field(pattern="^(external_dependency|approval|resource_access|capacity|partial)$")
    affected_work: str
    dependency_owner_or_team: str | None = None
    deadline_text: str | None = None
    suggested_action: str | None = None
    source_quote: str


class DecisionOut(BaseModel):
    title: str
    rationale: str | None = None
    decided_by: str | None = None
    source_quote: str


class ExtractionResult(BaseModel):
    summary: str
    completed_items: list[CompletedItem] = []
    tasks: list[TaskOut] = []
    blockers: list[BlockerOut] = []
    decisions: list[DecisionOut] = []
    missing_information: list[str] = []


class ExtractRequest(BaseModel):
    # max_length: chống 1 request khổng lồ đốt quota LLM/embedding khi API public (review 18/07);
    # update/note thật dài nhất trong seed ~1k ký tự — 20k là trần rộng rãi.
    content: str = Field(min_length=1, max_length=20_000)
    type: str = "status_update"
    author: str | None = None
    team: str | None = None


class ExtractResponse(BaseModel):
    source_id: uuid.UUID
    contract_version: str = CONTRACT_VERSION
    provider: str  # fpt|openrouter|gemini|scripted|cache
    request_id: str | None = None
    extraction: ExtractionResult
    # CR-015: id record đã auto-commit, ĐÃ read-back từ DB — UI dùng cho hậu kiểm sửa/xóa
    record_ids: dict[str, list[uuid.UUID]] = {}
    # IA 18/07 đêm (additive): tham chiếu blocker↔task ĐÃ link (blocker_task_links,
    # read-back sau linking) — Inbox hiển thị "AI đã khớp task liên quan". similarity 0..1.
    # 18/07 tối (additive, luồng demo Lead): mỗi link kèm blocker_title/blocker_owner
    # (chiều task-mới↔blocker-mở) + blocked_task_count (đếm TOÀN bảng, không chỉ request này).
    links: list[dict] = []
    # 18/07 tối (additive): blocker trong tin nhắn TRÙNG blocker đã có (dedupe merged)
    # → [{id, title}] để FE hiện "Đã có trong kho — mở chi tiết" thay vì item mới.
    reused_blockers: list[dict] = []
    # Guard chống trùng 18/07 tối (fix paste-lại-mẫu nhân bản record): task/decision trùng
    # ĐÚNG title đã confirmed → tái dùng bản cũ, id cũ vào record_ids + liệt kê ở đây.
    reused_tasks: list[dict] = []
    reused_decisions: list[dict] = []


class ConfirmRequest(BaseModel):
    source_id: uuid.UUID
    # id các record draft được giữ lại sau khi user review (đã sửa/loại trên UI)
    task_ids: list[uuid.UUID] = []
    blocker_ids: list[uuid.UUID] = []
    decision_ids: list[uuid.UUID] = []


class RecordPatch(BaseModel):
    """Hậu kiểm CR-015 — chỉ field nghiệp vụ. source_quote/state/source_id/embedding là bất biến,
    không sửa được qua API (evidence là lời hứa của sản phẩm). Field áp cho kind nào: records.py."""
    title: str | None = None
    status: str | None = Field(default=None, pattern="^(todo|in_progress|blocked|done)$")
    owner: str | None = None
    team: str | None = None
    deadline_text: str | None = None
    type: str | None = Field(
        default=None, pattern="^(external_dependency|approval|resource_access|capacity|partial)$")
    affected_work: str | None = None
    dependency_owner_or_team: str | None = None
    suggested_action: str | None = None
    rationale: str | None = None
    decided_by: str | None = None
    # CR-032 (form Cập nhật công việc — tasks only, whitelist thật ở records._EDITABLE):
    description: str | None = Field(default=None, max_length=500)   # mockup counter /500
    start_at: datetime | None = None                                # ngày bắt đầu


class TaskCreate(BaseModel):
    """CR-032: form "Tạo mới công việc" (mockup docs/BA/cap-nhat-cong-viec-khong-trang-thai.html
    — Nam+Phượng duyệt). Task NGƯỜI tạo: KHÔNG source_quote (CR-031), vào thẳng state='confirmed'.
    4 field bắt buộc theo dấu * trên mockup: giao cho, tiêu đề, ngày bắt đầu, ngày kết thúc.
    Ngày kết thúc đi vào deadline_text dạng dd/mm/yyyy tường minh (CR-027 resolve — không cột end riêng);
    form KHÔNG có field trạng thái → BE default 'todo'."""
    title: str = Field(min_length=1, max_length=120)          # mockup counter /120 (DB chứa tới 300)
    owner: str = Field(min_length=1, max_length=120)          # "Giao cho"
    start_at: datetime                                        # "Ngày bắt đầu" (FE gửi ISO date)
    deadline_text: str = Field(min_length=1, max_length=120)  # "Ngày kết thúc" dd/mm/yyyy
    description: str | None = Field(default=None, max_length=500)
    team: str | None = Field(default=None, max_length=120)
    author: str | None = None   # người bấm tạo — vào confirmed_by + audit actor


class ActionCreate(BaseModel):
    title: str
    assignee: str
    due_date_text: str
    # CR-034: mô tả từ form "Tạo việc cần làm" (Pulse, mockup BA) — optional additive
    description: str | None = Field(default=None, max_length=500)
    linked_blocker_id: uuid.UUID | None = None
    # FEAT-05 biên (DEMO-FEAT): NGƯỜI GIAO việc — attribution vào audit action_created
    # (assignee = người NHẬN, không phải người tạo). Optional additive: FE chưa gửi vẫn chạy.
    author: str | None = None
    # 18/07 chiều (additive): follow-up từ TASK card — giao việc + cập nhật chính task đó
    # (owner/status/deadline_text…) trong CÙNG MỘT transaction, khỏi PATCH rời 2 call.
    # task_patch dùng CHUNG whitelist/bất biến với hậu kiểm (records.apply_record_patch).
    # Lưu ý: linked_task_id KHÔNG có cột trên bảng actions (không đổi schema trước freeze)
    # — tham chiếu ghi vào audit; cột riêng là roadmap.
    linked_task_id: uuid.UUID | None = None
    task_patch: RecordPatch | None = None


class SearchRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1_000)
    # DISP-24: người hỏi — attribution cho log adapter (actor), KHÔNG vào cache key.
    # Optional additive: FE chưa gửi vẫn chạy (actor=null); Tú gửi lúc nào cũng được.
    author: str | None = None


class SourceCard(BaseModel):
    quote: str
    source_id: uuid.UUID | None = None
    type: str
    created_at: str
    # Popup "nguồn gốc" (18/07 tối): FE bấm trích dẫn → hiện toàn văn update gốc + tác giả.
    # Additive/optional — client cũ không đọc 2 field này vẫn chạy. quote là 1 đoạn của content.
    author: str | None = None
    content: str | None = None


class SearchResponse(BaseModel):
    answer: str | None = None
    sources: list[SourceCard] = []
    no_evidence: bool = False
    provider: str | None = None
    request_id: str | None = None
