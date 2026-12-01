import logging
import os
import uuid

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import Document, Page, Quiz, User
from ..schemas import DocumentDetail, DocumentOut, PagePreview
from ..services.pdf_processor import extract_pages
from ..services.rag import index_document
from ..utils.errors import AppError

log = logging.getLogger(__name__)
router = APIRouter()


@router.post("/upload-pdf", response_model=DocumentOut, status_code=201)
def upload_pdf(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    name = os.path.basename((file.filename or "").strip())
    if not name.lower().endswith(".pdf"):
        raise AppError(400, "Only PDF files are allowed.")
    limit = config.MAX_UPLOAD_MB * 1024 * 1024
    data = file.file.read(limit + 1)
    if len(data) > limit:
        raise AppError(413, f"File is too large. The limit is {config.MAX_UPLOAD_MB} MB.")
    if not data.startswith(b"%PDF-"):
        raise AppError(400, "This file is not a valid PDF.")

    user_dir = config.UPLOAD_DIR / user.id
    user_dir.mkdir(parents=True, exist_ok=True)
    path = user_dir / f"{uuid.uuid4().hex}.pdf"
    path.write_bytes(data)
    try:
        pages = extract_pages(path)
        doc = Document(user_id=user.id, filename=name[:200], stored_path=str(path), page_count=len(pages),
                       char_count=sum(len(t) for _, t in pages), status="processing")
        db.add(doc)
        db.flush()
        db.add_all(Page(document_id=doc.id, page_number=n, text=t) for n, t in pages)
        index_document(db, doc, pages)
        doc.status = "ready"
        db.commit()
        db.refresh(doc)
        log.info("Document %s ready (%s pages)", doc.id, doc.page_count)
        return doc
    except Exception:
        db.rollback()
        path.unlink(missing_ok=True)
        raise


@router.get("/documents", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Document).filter(Document.user_id == user.id).order_by(Document.created_at.desc()).all()


@router.get("/documents/{document_id}", response_model=DocumentDetail)
def get_document(document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, document_id, require_ready=False)
    pages = db.query(Page).filter(Page.document_id == doc.id).order_by(Page.page_number).all()
    previews = [PagePreview(page_number=p.page_number, char_count=len(p.text), preview=p.text.strip()[:300]) for p in pages]
    return DocumentDetail(**DocumentOut.model_validate(doc).model_dump(), pages=previews)


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, document_id, require_ready=False)
    path = doc.stored_path
    db.delete(doc)
    db.commit()
    try:
        os.remove(path)
    except OSError:
        pass


@router.get("/stats")
def stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    docs = db.query(Document).filter(Document.user_id == user.id, Document.status == "ready")
    pages = db.query(func.coalesce(func.sum(Document.page_count), 0)).filter(
        Document.user_id == user.id, Document.status == "ready").scalar()
    done = db.query(Quiz).filter(Quiz.user_id == user.id, Quiz.score.isnot(None), Quiz.total > 0).all()
    avg = round(sum(q.score * 100 / q.total for q in done) / len(done), 1) if done else None
    return {"documents": docs.count(), "pages": int(pages), "quizzes_taken": len(done), "average_score": avg}
