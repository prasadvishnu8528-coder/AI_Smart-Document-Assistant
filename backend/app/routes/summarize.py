from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import User
from ..schemas import SummarizeRequest
from ..services.summarizer import summarize

router = APIRouter()


@router.post("/summarize")
def summarize_route(req: SummarizeRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    return {"mode": req.mode, "summary": summarize(db, doc, req.mode)}
