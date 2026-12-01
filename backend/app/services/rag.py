"""Retrieval: embed chunks once at upload, then find the closest chunks for a question."""
import numpy as np
from sqlalchemy.orm import Session

from ..models import Chunk, Document
from ..utils.errors import AppError
from .chunker import chunk_pages
from .gemini_client import embed


def index_document(db: Session, doc: Document, pages: list[tuple[int, str]]) -> int:
    chunks = chunk_pages(pages)
    if not chunks:
        raise AppError(422, "No usable text was found in this PDF.")
    vectors = embed([text for _, text in chunks], "RETRIEVAL_DOCUMENT")
    db.add_all(Chunk(document_id=doc.id, page_number=p, text=t, embedding=v.tolist())
               for (p, t), v in zip(chunks, vectors))
    return len(chunks)


def retrieve(db: Session, document_id: int, query: str, k: int = 6) -> list[tuple[Chunk, float]]:
    rows = db.query(Chunk).filter(Chunk.document_id == document_id).all()
    if not rows:
        return []
    matrix = np.array([r.embedding for r in rows], dtype=np.float32)
    q = embed([query], "RETRIEVAL_QUERY")[0]
    scores = matrix @ q  # cosine similarity (all vectors are normalised)
    order = np.argsort(-scores)[:k]
    return [(rows[i], float(scores[i])) for i in order]
