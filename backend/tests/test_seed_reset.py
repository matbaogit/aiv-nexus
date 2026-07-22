"""seed --reset (owner: Lâm) — đường nạp lại khi Phượng sửa giọng update (BA/04 §10.1).

Vì sao phải reset chứ không nạp đè: source bất biến (không UPDATE được), idempotent theo
content_hash → giọng mới = hash mới = source BẢN MỚI chen cạnh bản cũ, còn fact cũ (skip
theo seed_key) vẫn trỏ evidence giọng cũ. Test mô phỏng đúng kịch bản đó trên PG fixture.

_reset(engine_) nhận engine tường minh — test truyền engine của fixture db, KHÔNG đụng
engine global (bài học f108b86: đường test không bao giờ được với tới DB demo).
"""
import pytest

from app.models import SourceDocument, Task
from app.seed import _reset


def _add(db, content: str, quote: str):
    src = SourceDocument(type="status_update", content=content, author="Trang",
                         content_hash=__import__("hashlib").sha256(content.encode()).hexdigest())
    db.add(src)
    db.flush()
    db.add(Task(seed_key="T-13", title="Lên kịch bản MC", status="in_progress",
                source_quote=quote, source_id=src.id))
    db.commit()


def test_reset_clears_old_voice_for_reseed(db, monkeypatch):
    """Giọng cũ nạp rồi → reset → nạp giọng mới: KHÔNG còn bản cũ, fact trỏ nguồn mới."""
    monkeypatch.setattr("app.config.ALLOW_RESET", True)
    engine = db.get_bind()
    _add(db, "Kịch bản MC em đang phác, hạn tuần sau.", "đang phác, hạn tuần sau")

    counts = _reset(engine)
    assert counts["source_documents"] == 1 and counts["tasks"] == 1

    # sau drop_all, fixture pattern: create_all lại rồi nạp giọng mới
    from app.db import Base
    from app.models import ensure_vector_extension, ensure_vector_indexes
    ensure_vector_extension(engine)
    Base.metadata.create_all(engine)
    ensure_vector_indexes(engine)
    _add(db, "Kịch bản MC em phác xong nửa rồi nha, tuần sau chốt.", "phác xong nửa rồi")

    sources = db.query(SourceDocument).all()
    assert len(sources) == 1                      # KHÔNG còn bản giọng cũ chen cạnh
    assert "xong nửa" in sources[0].content
    task = db.query(Task).filter(Task.seed_key == "T-13").one()
    assert task.source_id == sources[0].id        # fact trỏ NGUỒN MỚI


def test_reset_blocked_without_allow_reset(db, monkeypatch):
    """Guard: ALLOW_RESET=false → SystemExit, KHÔNG drop gì (môi trường thật an toàn)."""
    monkeypatch.setattr("app.config.ALLOW_RESET", False)
    _add(db, "update nào đó", "quote")
    with pytest.raises(SystemExit, match="ALLOW_RESET"):
        _reset(db.get_bind())
    assert db.query(SourceDocument).count() == 1  # còn nguyên


def test_reset_on_empty_db_returns_zero_counts(db, monkeypatch):
    """DB mới tinh (bảng đã drop) → counts 0, không nổ."""
    monkeypatch.setattr("app.config.ALLOW_RESET", True)
    engine = db.get_bind()
    _reset(engine)               # lần 1: drop bảng fixture vừa tạo
    counts = _reset(engine)      # lần 2: bảng không tồn tại → 0 hết, không exception
    assert set(counts.values()) == {0}
    # trả lại schema cho fixture dọn dẹp bình thường
    from app.db import Base
    from app.models import ensure_vector_extension
    ensure_vector_extension(engine)
    Base.metadata.create_all(engine)
