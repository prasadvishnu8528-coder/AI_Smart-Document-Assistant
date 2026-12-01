from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user, get_owned_document
from ..models import Quiz, User
from ..schemas import QuizRequest, QuizSubmit
from ..services.mcq_generator import generate_mcqs
from ..utils.errors import AppError

router = APIRouter()


@router.post("/generate-quiz")
def generate_quiz(req: QuizRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = get_owned_document(db, user, req.document_id)
    qs = [q.model_dump() for q in generate_mcqs(db, doc, req.count, req.difficulty)]
    quiz = Quiz(user_id=user.id, document_id=doc.id, questions=qs, total=len(qs))
    db.add(quiz)
    db.commit()
    # Answers stay on the server until the quiz is submitted.
    public = [{"question": q["question"], "options": q["options"], "difficulty": q["difficulty"]} for q in qs]
    return {"quiz_id": quiz.id, "document_id": doc.id, "questions": public}


@router.post("/quiz/{quiz_id}/submit")
def submit_quiz(quiz_id: int, body: QuizSubmit, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == user.id).first()
    if not quiz:
        raise AppError(404, "Quiz not found.")
    if quiz.submitted_at:
        raise AppError(409, "This quiz was already submitted.")
    if len(body.answers) != len(quiz.questions):
        raise AppError(422, f"Expected {len(quiz.questions)} answers.")
    results, score = [], 0
    for q, a in zip(quiz.questions, body.answers):
        ok = a == q["correct_index"]
        score += ok
        results.append({"question": q["question"], "options": q["options"], "selected": a,
                        "correct_index": q["correct_index"], "is_correct": ok,
                        "explanation": q["explanation"], "page": q.get("page")})
    quiz.score, quiz.submitted_at = score, datetime.utcnow()
    db.commit()
    return {"score": score, "total": quiz.total, "percentage": round(score * 100 / quiz.total, 1), "results": results}
