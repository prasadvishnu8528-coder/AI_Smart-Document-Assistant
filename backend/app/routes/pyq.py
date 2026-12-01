import logging
import re
from fastapi import APIRouter, Depends, Header
from sqlalchemy import func
from sqlalchemy.orm import Session
from .. import config
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import PYQ, User
from ..schemas import MatchPYQRequest, PYQImport
from ..services.gemini_client import embed
from ..services.pyq_matcher import match_pyq
from ..utils.errors import AppError

log = logging.getLogger(__name__)
router = APIRouter()


@router.post("/match-pyq")
def match(req: MatchPYQRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    return match_pyq(db, doc, req.exam)


@router.get("/pyq/count")
def pyq_count(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(PYQ.exam, func.count(PYQ.id)).group_by(PYQ.exam).all()
    return {"total": sum(c for _, c in rows), "exams": [{"exam": e, "count": c} for e, c in rows]}


@router.post("/pyq/import")
def import_pyq(body: PYQImport, x_admin_key: str | None = Header(default=None), db: Session = Depends(get_db)):
    """Admin-only. Adds VERIFIED previous-year questions you have sourced yourself."""
    if not config.ADMIN_KEY or x_admin_key != config.ADMIN_KEY:
        raise AppError(403, "Admin key required. Set ADMIN_KEY in .env and send it in the X-Admin-Key header.")
    norm = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
    existing = {(p.exam.lower(), p.year, norm(p.question)) for p in db.query(PYQ).all()}
    fresh = []
    for item in body.items:
        key = (item.exam.lower(), item.year, norm(item.question))
        if key not in existing:
            existing.add(key)
            fresh.append(item)
    if fresh:
        vecs = embed([i.question for i in fresh], "SEMANTIC_SIMILARITY")
        db.add_all(PYQ(exam=i.exam, year=i.year, question=i.question, source=i.source, embedding=v.tolist())
                   for i, v in zip(fresh, vecs))
        db.commit()
    log.info("Imported %s PYQs (%s duplicates skipped)", len(fresh), len(body.items) - len(fresh))
    return {"imported": len(fresh), "skipped_duplicates": len(body.items) - len(fresh)}
