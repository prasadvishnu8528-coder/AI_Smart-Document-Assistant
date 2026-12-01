from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import User
from ..schemas import ChatRequest, ChatResponse
from ..services.chat_service import answer_question

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    return answer_question(db, doc, req.question, req.history)
