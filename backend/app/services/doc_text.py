import math
from sqlalchemy.orm import Session
from ..models import Page


def _pages(db: Session, document_id: int) -> list[Page]:
    return db.query(Page).filter(Page.document_id == document_id).order_by(Page.page_number).all()


def _fmt(p: Page) -> str:
    return f"[Page {p.page_number}]\n{p.text.strip()}"


def get_document_text(db: Session, document_id: int, max_chars: int = 60000) -> str:
    """Whole document text with page markers. If too long, keep evenly spaced pages so the whole book is covered."""
    pages = [p for p in _pages(db, document_id) if p.text.strip()]
    total = sum(len(p.text) for p in pages)
    if total > max_chars:
        pages = pages[::math.ceil(total / max_chars)]
    return "\n\n".join(_fmt(p) for p in pages)[:max_chars]


def page_batches(db: Session, document_id: int, max_chars: int = 30000) -> list[str]:
    """Split the full text into consecutive batches (used for map-reduce summarising)."""
    batches, current, size = [], [], 0
    for p in _pages(db, document_id):
        if not p.text.strip():
            continue
        block = _fmt(p)
        if current and size + len(block) > max_chars:
            batches.append("\n\n".join(current))
            current, size = [], 0
        current.append(block)
        size += len(block)
    if current:
        batches.append("\n\n".join(current))
    return batches
