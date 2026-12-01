from fastapi import Depends, Header
from sqlalchemy.orm import Session
from .database import get_db
from .models import Document, User
from .utils.errors import AppError


def get_current_user(x_user_token: str | None = Header(default=None), db: Session = Depends(get_db)) -> User:
    if not x_user_token:
        raise AppError(401, "Missing session. Reload the page to start a new session.")
    user = db.get(User, x_user_token)
    if not user:
        raise AppError(401, "Invalid session. Reload the page to start a new session.")
    return user


def get_owned_document(db: Session, user: User, document_id: int, require_ready: bool = True) -> Document:
    """Every document lookup goes through here so users can never touch each other's data."""
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == user.id).first()
    if not doc:
        raise AppError(404, "Document not found.")
    if require_ready and doc.status != "ready":
        raise AppError(409, "This document is not ready yet.")
    return doc
