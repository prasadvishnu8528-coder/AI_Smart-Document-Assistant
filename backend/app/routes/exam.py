from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import User
from ..schemas import AnalyzeExamRequest
from ..services.exam_analyzer import analyze_exam

router = APIRouter()


@router.post("/analyze-exam")
def analyze(req: AnalyzeExamRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    return analyze_exam(db, doc, req.exam.strip())
