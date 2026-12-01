from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import User
from ..schemas import MCQRequest
from ..services.mcq_generator import generate_mcqs

router = APIRouter()


@router.post("/generate-mcq")
def generate_mcq(req: MCQRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    qs = generate_mcqs(db, doc, req.count, req.difficulty, req.topic)
    return {"questions": [q.model_dump() for q in qs]}
