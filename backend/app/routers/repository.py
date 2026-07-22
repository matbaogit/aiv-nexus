"""GET /api/v1/repository — snapshot Kho Dữ Liệu (CR-025, [nam→duc review]).

READ-ONLY, một endpoint duy nhất cho màn `frontend/(admin)/repository` (UI Lead port từ
docs/mockup). Shape trả về BÁM NGUYÊN VĂN `frontend/src/lib/api/types.ts::RepositorySnapshot`
(quy tắc derive giống mock.ts để lật seam không lệch pixel):
  - documents.title = câu/dòng đầu của content, cắt 80 ký tự.
  - tasks.progress  = quy đổi TỪ STATUS (done=100 · in_progress=50 · blocked=25 · todo=0)
    — KHÔNG phải tiến độ nghiệp vụ thật, không có cột progress trong DB (CR-025 ghi rõ).
  - dependencies    = mỗi việc trong Blocker.affected_work (tách "; ", trim, bỏ rỗng, dedupe)
    → 1 dòng; nếu có link THẬT trong blocker_task_links (linking service CR-015 đã tạo,
    similarity qua threshold từ lúc ghi) thì waiting_on kèm nhãn task đã khớp.
  - persons/teams   = models_linking (auto-create CR-015 §3): mention_count = len(mention_trace);
    auto_created luôn True vì bảng này CHỈ do hệ thống ghi (resolve_person/team).
Auth: đòi session như nhóm endpoint ghi (màn quản trị — BGK vẫn vào được vì FE tự login demo).
Chỉ đọc trong MỘT session/transaction → snapshot nhất quán. Mỗi mảng sort ổn định + cap 200.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import require_session
from ..db import get_db
from ..models import Blocker, Decision, SourceDocument, Task
from ..models_linking import BlockerTaskLink, Person, Team

router = APIRouter(tags=["repository"], dependencies=[Depends(require_session)])

_CAP = 200  # demo vài chục dòng; cap để snapshot không phình theo thời gian
_PROGRESS = {"done": 100, "in_progress": 50, "blocked": 25, "todo": 0}


def _title(content: str) -> str:
    first = content.replace("\n", ".").split(".")[0].strip()
    return (first[:80] or "Cập nhật không tiêu đề")


def _iso(dt) -> str:
    return dt.isoformat() if dt else ""


def _split_affected(affected_work: str) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for part in (affected_work or "").split(";"):
        item = part.strip()
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


@router.get("/repository")
def repository_snapshot(db: Session = Depends(get_db)):
    sources = (db.query(SourceDocument)
               .order_by(SourceDocument.created_at.desc(), SourceDocument.id).limit(_CAP).all())
    tasks = (db.query(Task).filter(Task.state == "confirmed")
             .order_by(Task.last_update_at.desc(), Task.id).limit(_CAP).all())
    blockers = (db.query(Blocker).filter(Blocker.state == "confirmed")
                .order_by(Blocker.confirmed_at.desc(), Blocker.id).limit(_CAP).all())
    decisions = (db.query(Decision).filter(Decision.state == "confirmed")
                 .order_by(Decision.confirmed_at.desc(), Decision.id).limit(_CAP).all())
    links = db.query(BlockerTaskLink).limit(_CAP * 2).all()
    persons = db.query(Person).order_by(Person.created_at, Person.id).limit(_CAP).all()
    teams = db.query(Team).order_by(Team.created_at, Team.id).limit(_CAP).all()

    # task_id -> title để enrich dependency từ link thật (không tính similarity mới lúc query)
    task_title = {t.id: t.title for t in tasks}
    linked: dict = {}  # (blocker_id, affected_item) -> task title đã khớp
    for l in links:
        if l.task_id in task_title:
            linked[(l.blocker_id, l.affected_item)] = task_title[l.task_id]

    dependencies = []
    for b in blockers:
        for i, item in enumerate(_split_affected(b.affected_work)):
            matched = linked.get((b.id, item))
            dependencies.append({
                "id": f"{b.id}-dep-{i}",
                "blocked_task": matched or item,     # ưu tiên nhãn task đã link thật
                "waiting_on": b.dependency_owner_or_team or b.title,
                "owner": b.dependency_owner_or_team,
                "team": None,
                "source_quote": b.source_quote,
            })

    def entity(rows):
        return [{
            "id": e.id, "name": e.name,
            "team": getattr(e, "team", None),
            "auto_created": True,  # bảng chỉ do linking service ghi (CR-015 §3)
            "mention_count": len(e.mention_trace or []),
        } for e in rows]

    return {
        "documents": [{
            "id": s.id, "type": s.type, "title": _title(s.content),
            "author": s.author, "team": s.team,
            "created_at": _iso(s.created_at), "content": s.content,
        } for s in sources],
        "tasks": [{
            "id": t.id, "title": t.title, "owner": t.owner, "team": t.team,
            "deadline_text": t.deadline_text, "status": t.status,
            "progress": _PROGRESS.get(t.status, 0),
            "source_quote": t.source_quote,
            # CR-032: 2 field form Tạo/Cập nhật công việc (null với task AI trích)
            "description": t.description,
            "start_at": _iso(t.start_at) if t.start_at else None,
        } for t in tasks],
        "blockers": [{
            "id": b.id, "title": b.title, "affected_work": b.affected_work,
            "type": b.type, "owner": b.dependency_owner_or_team, "team": None,
            "resolved": False,  # chưa có trạng thái resolved trong schema — roadmap CR-025
            "source_quote": b.source_quote,
        } for b in blockers],
        "decisions": [{
            "id": d.id, "title": d.title, "rationale": d.rationale,
            "decided_by": d.decided_by,
            "created_at": _iso(d.decided_at or d.confirmed_at),
            "source_quote": d.source_quote,
        } for d in decisions],
        "dependencies": dependencies,
        "persons": entity(persons),
        "teams": entity(teams),
    }
