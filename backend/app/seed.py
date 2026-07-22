"""Seed loader — owner: Lâm (data theo artefact Phượng docs/BA/04). Chạy: python -m app.seed

RESET (nạp lại từ đầu): python -m app.seed --reset — CẦN khi Phượng sửa giọng update
(content đổi → content_hash đổi → nạp đè sẽ tạo source BẢN MỚI nằm cạnh bản giọng cũ
vì source bất biến không update được, còn fact cũ skip theo seed_key vẫn trỏ evidence
giọng cũ). Reset = drop_all + create_all + seed sạch; guard ALLOW_RESET (config) —
sau reset phải paste lại U-01 (demo arc). Audit ghi event demo_reset.

Nạp mọi *.json trong SEED_DIR (fixtures/seed/). Đặc điểm (CR-014 + BA/04):
  - IDEMPOTENT theo KHÓA TỰ NHIÊN, không theo title:
      · sources  → content_hash = SHA-256(content)  (chặn paste trùng, cột unique)
      · tasks/blockers/decisions → seed_key         (khóa viết thẳng trong fixture)
      · persons/teams → name_normalized             (dedupe khớp app/linking.py)
    Chạy lại loader KHÔNG nhân đôi bản ghi.
  - NGÀY TƯƠNG ĐỐI (BA/04 §2 — bắt buộc): field ngày nhận "T", "T-5", "T+1"… quy đổi
    theo NGÀY CHẠY LOADER (T). Không được ghi ngày cứng, nếu không R04/R06/R07 lệch
    theo ngày demo. Vẫn chấp nhận ISO tuyệt đối (fallback). Override T qua env
    SEED_BASE_DATE=YYYY-MM-DD để tái lập.
  - state='confirmed' PHẢI kèm confirmed_at (CHECK ck_*_confirm_coherent) — fixture set sẵn.
"""
import glob
import hashlib
import json
import logging
import os
import re
from datetime import datetime, time, timedelta, timezone

from .config import SEED_DIR
from .db import Base, SessionLocal, engine
from .models import (
    AuditLog,
    Blocker,
    Decision,
    SourceDocument,
    Task,
    ensure_actions_schema,
    ensure_immutability_triggers,
    ensure_notification_state_schema,
    ensure_source_embedding_schema,
    ensure_tasks_schema,
    ensure_vector_extension,
    ensure_vector_indexes,
)

logger = logging.getLogger(__name__)

# Bảng fact seed trực tiếp (Person/Team xử lý riêng vì thuộc models_linking + cần normalize).
FACT_MODELS = {"tasks": Task, "blockers": Blocker, "decisions": Decision}
# CR-015: chỉ Task/Blocker cần embedding cho vector link (Decision không tham gia linking).
_EMBED_FACT_KEYS = {"tasks", "blockers"}
DATE_FIELDS = {"deadline_at", "last_update_at", "decided_at",
               "confirmed_at", "created_at", "ingested_at",
               "resolved_at"}  # CR-037: seed được blocker "đã giải quyết" (offset T±n)
_TZ = timezone(timedelta(hours=7))          # +07 — giờ VN, cho ngày trong seed trông thật
_OFFSET_RE = re.compile(r"^T([+-]\d+)?$")   # "T", "T-5", "T+1"


def _seed_embed(text: str):
    """Vector cho CR-015 link blocker↔task / dedupe Person-Team. FAIL-SOFT như
    extract._embed_or_none: lỗi hoặc thiếu GEMINI_API_KEY → None, seed VẪN nạp xong
    (embedding nullable, linking retry sau). Cache-first (llm.embedding) → reseed lần 2 free.
    Import trễ: chỉ kéo llm khi thật sự backfill (giữ seed chạy được cả khi env thiếu key)."""
    try:
        from llm.embedding import embed_text
        return embed_text(text)
    except Exception as exc:  # noqa: BLE001 — embed hỏng không được chặn seed
        logger.warning("seed embed fail-soft %r: %s", text[:40], exc)
        return None


def _base_date() -> datetime:
    """T = mốc quy đổi offset. Mặc định hôm nay 17:00 +07; override SEED_BASE_DATE."""
    override = os.getenv("SEED_BASE_DATE")
    day = datetime.strptime(override, "%Y-%m-%d").date() if override else datetime.now(_TZ).date()
    return datetime.combine(day, time(17, 0), tzinfo=_TZ)


def _resolve_dates(row: dict, base: datetime) -> dict:
    """Quy đổi mọi DATE_FIELDS: offset 'T±n' → base±n ngày; chuỗi ISO → parse; None giữ nguyên."""
    for k in DATE_FIELDS:
        v = row.get(k)
        if not isinstance(v, str):
            continue
        m = _OFFSET_RE.match(v.strip())
        if m:
            row[k] = base + timedelta(days=int(m.group(1) or 0))
        else:
            row[k] = datetime.fromisoformat(v)
    return row


def _seed_sources(db, rows: list, base: int, refs: dict) -> int:
    """Nạp sources; điền refs["U-03"] = id — kể cả source ĐÃ tồn tại (chạy lại vẫn
    resolve được source_ref cho fact thêm sau). `seed_ref` là khóa fixture, KHÔNG phải cột."""
    added = 0
    for row in rows:
        row = _resolve_dates(dict(row), base)
        ref = row.pop("seed_ref", None)
        content = row.get("content", "")
        digest = hashlib.sha256(content.encode("utf-8")).hexdigest()
        existing = db.query(SourceDocument).filter(SourceDocument.content_hash == digest).first()
        if existing:
            if ref:
                refs[ref] = existing.id
            continue  # idempotent theo content_hash
        row["content_hash"] = digest
        # Hybrid kho dữ liệu (18/07): embed CONTENT để Memory Search tra cả raw source
        # (fail-soft: thiếu key → None, search bỏ vector, keyword vẫn chạy).
        row["embedding"] = _seed_embed(content)
        src = SourceDocument(**row)
        db.add(src)
        db.flush()  # cần id ngay cho refs
        if ref:
            refs[ref] = src.id
        added += 1
    return added


def _seed_facts(db, key: str, model, rows: list, base: int, refs: dict) -> int:
    """`source_ref: "U-03"` trong fixture → FK source_id thật (UAT-08: source card phải
    bấm về được nguồn). Ref không resolve được → fail to, đừng nạp data cụt evidence."""
    added = 0
    for row in rows:
        row = dict(row)
        sk = row.get("seed_key")
        if sk and db.query(model).filter(model.seed_key == sk).first():
            continue  # idempotent theo seed_key
        ref = row.pop("source_ref", None)
        if ref:
            if ref not in refs:
                raise ValueError(f"{key} seed_key={sk}: source_ref {ref!r} không có trong sources")
            row["source_id"] = refs[ref]
        # CR-015 backfill (DISP-25): embed title cho Task/Blocker → vector link chạy thật
        # trên seed (không chỉ khi extract live). KHÔNG đổi content/shape — chỉ thêm cột vector.
        if key in _EMBED_FACT_KEYS:
            row["embedding"] = _seed_embed(row.get("title", ""))
        db.add(model(**_resolve_dates(row, base)))
        added += 1
    return added


def _seed_entities(db, data: dict) -> int:
    """persons/teams — bảng của Đông (models_linking, CR-018). Seed để UI hiện đủ 8 người/4
    team (UAT-03) VÀ để live-paste (UAT-04) dedupe trúng entity có sẵn thay vì tạo trùng.
    name_normalized dùng CHUNG normalize_mention với app/linking.py → dedupe nhất quán.
    embedding backfill từ name_normalized (DISP-25, fail-soft None nếu embed lỗi) → live-paste
    dedupe trúng entity seed bằng vector ngay, không chờ mention thật xuất hiện lần sau.
    Đông DUYỆT 18/07: marker mention_trace='seed' đúng provenance seed, không vi phạm
    CR-015 §3 (áp cho entity AI tạo); resolve_person append record_id thật khi live
    dedupe trúng → audit đủ.
    """
    from llm.linking import normalize_mention              # import trễ: tránh kéo llm khi chỉ seed fact
    from .models_linking import Person, Team

    added = 0
    for key, model in (("persons", Person), ("teams", Team)):
        for row in rows_of(data, key):
            name = row["name"]
            norm = normalize_mention(name)
            if db.query(model).filter(model.name_normalized == norm).first():
                continue  # idempotent theo name_normalized
            # CR-015 backfill (DISP-25): embed name_normalized → dedupe live-paste trúng
            # entity seed bằng vector (fail-soft: None nếu embed lỗi, resolve điền sau).
            db.add(model(name=name, name_normalized=norm, embedding=_seed_embed(norm),
                         mention_trace=[{"record_id": "seed", "field": "seed"}]))
            added += 1
    return added


def rows_of(data: dict, key: str) -> list:
    return data.get(key, []) or []


def _reset(engine_) -> dict:
    """Drop sạch schema (giọng update đổi thì không có đường nào khác — source bất biến).
    Guard: ALLOW_RESET=true; trả counts trước khi drop để in cho người chạy thấy mất gì.
    DROP TABLE là DDL — trigger immutability không chặn (nó chỉ chặn UPDATE/DELETE row).
    """
    from sqlalchemy.orm import Session

    from .config import ALLOW_RESET
    if not ALLOW_RESET:
        raise SystemExit("--reset bị chặn: ALLOW_RESET != true (đúng chủ đích trên môi trường thật)")
    counts = {}
    for m in (SourceDocument, Task, Blocker, Decision, AuditLog):
        with Session(engine_) as db:   # bind đúng engine_ được truyền — không lấy SessionLocal global
            try:
                counts[m.__tablename__] = db.query(m).count()
            except Exception:   # bảng chưa tồn tại (DB mới) → 0, đừng chặn reset
                counts[m.__tablename__] = 0
    Base.metadata.drop_all(engine_)
    return counts


def run(reset: bool = False) -> None:
    base = _base_date()
    ensure_vector_extension(engine)   # pgvector trước create_all (seed chạy độc lập trên DB mới)
    ensure_notification_state_schema(engine)  # vá bảng bản cũ thiếu level TRƯỚC create_all (CR-025)
    import app.models_linking  # noqa: F401 — đăng ký persons/teams vào metadata TRƯỚC create_all
    dropped = None
    if reset:
        dropped = _reset(engine)
        print(f"reset: dropped {dropped}")
    Base.metadata.create_all(engine)
    ensure_tasks_schema(engine)   # CR-031: DB cũ chạy seed không --reset vẫn nhận cột mới (additive; DB mới = no-op)
    ensure_actions_schema(engine)  # CR-034: cột description cho actions (additive)
    ensure_source_embedding_schema(engine)  # 18/07: cột embedding hybrid kho dữ liệu (additive, DB cũ không mất data)
    ensure_vector_indexes(engine)
    ensure_immutability_triggers(engine)  # chốt chặn DB-level (main.py chưa gọi — vùng Đức, đề xuất sau)

    db = SessionLocal()
    if dropped is not None:
        db.add(AuditLog(event="demo_reset", detail=json.dumps(
            {"dropped": dropped, "by": "seed --reset"})))
    added = 0
    for path in sorted(glob.glob(os.path.join(SEED_DIR, "*.json"))):
        data = json.load(open(path, encoding="utf-8"))
        refs: dict = {}  # "U-03" -> source id, phạm vi từng file fixture
        added += _seed_sources(db, rows_of(data, "sources"), base, refs)
        for key, model in FACT_MODELS.items():
            added += _seed_facts(db, key, model, rows_of(data, key), base, refs)
        added += _seed_entities(db, data)

    db.add(AuditLog(event="seed_loaded", detail=json.dumps(
        {"added": added, "dir": SEED_DIR, "base_date": base.date().isoformat()})))
    db.commit()
    db.close()
    print(f"seed: +{added} records from {SEED_DIR} (T={base.date().isoformat()})")


if __name__ == "__main__":
    import sys
    run(reset="--reset" in sys.argv[1:])
