import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import SessionOut

router = APIRouter()


@router.post("/session", response_model=SessionOut)
def create_session(db: Session = Depends(get_db)):
    """Anonymous session: a random token that scopes all of a person's data."""
    user = User(id=uuid.uuid4().hex)
    db.add(user)
    db.commit()
    return SessionOut(token=user.id)
